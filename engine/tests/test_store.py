from types import SimpleNamespace

from orkeflow_engine.db import SupabaseStore
from orkeflow_engine.models import Page, StepResult

RUN = "5582f9b4-6b82-442f-82b9-cb11425e9458"


class FakeQuery:
    """Records a supabase-py query chain; execute() answers with the next queued data for the table."""

    def __init__(self, client, table):
        self.client, self.table, self.ops = client, table, []

    def __getattr__(self, op):
        def call(*args, **kwargs):
            self.ops.append((op, args, kwargs))
            return self
        return call

    def execute(self):
        self.client.log.append((self.table, self.ops))
        queue = self.client.answers.get(self.table, [])
        return SimpleNamespace(data=queue.pop(0) if queue else [])


class FakeClient:
    def __init__(self, **answers):
        self.answers, self.log = answers, []

    def table(self, name):
        return FakeQuery(self, name)


def ops(client, table):
    return [[(op, args) for op, args, _ in chain] for t, chain in client.log if t == table]


def test_claims_only_a_queued_run():
    client = FakeClient(pipeline_runs=[[{"id": RUN}], []])
    store = SupabaseStore(client)
    assert store.claim_run(RUN) is True
    assert store.claim_run(RUN) is False
    first = ops(client, "pipeline_runs")[0]
    assert ("eq", ("id", RUN)) in first
    assert ("eq", ("status", "queued")) in first


def test_loads_the_lead_through_its_run():
    lead_row = {"id": "L1", "name": "Ayşe", "email": "a@ornek.com", "site": "", "need": "x" * 20}
    store = SupabaseStore(FakeClient(pipeline_runs=[{"lead_id": "L1"}], leads=[lead_row]))
    assert store.load_lead(RUN).email == "a@ornek.com"


def test_returns_no_lead_for_an_unknown_run():
    store = SupabaseStore(FakeClient(pipeline_runs=[None]))
    assert store.load_lead(RUN) is None


def test_save_pages_replaces_earlier_pages_of_the_run():
    client = FakeClient()
    SupabaseStore(client).save_pages(RUN, [Page("https://ornek.com/", "Ana", "# x")])
    delete_chain, insert_chain = ops(client, "lead_pages")
    assert delete_chain[0][0] == "delete" and ("eq", ("run_id", RUN)) in delete_chain
    assert insert_chain[0] == ("insert", ([{"run_id": RUN, "url": "https://ornek.com/", "title": "Ana", "markdown": "# x"}],))


def test_finish_step_writes_status_output_and_error():
    client = FakeClient()
    SupabaseStore(client).finish_step(RUN, "scout", StepResult("failed", {"source": "description"}, error="crawl_empty"))
    (chain,) = ops(client, "pipeline_steps")
    op, (values,) = chain[0]
    assert op == "update"
    assert (values["status"], values["output"], values["error"]) == ("failed", {"source": "description"}, "crawl_empty")
    assert ("eq", ("agent", "scout")) in chain


def test_lists_succeeded_agents():
    store = SupabaseStore(FakeClient(pipeline_steps=[[{"agent": "intake"}]]))
    assert store.succeeded_agents(RUN) == {"intake"}
