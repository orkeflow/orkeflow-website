from orkeflow_engine.models import Lead, StepResult


def make_lead(**overrides) -> Lead:
    values = {
        "id": "3582f9b4-6b82-442f-82b9-cb11425e9458",
        "name": "Ayşe Yılmaz",
        "email": "ayse@ornek.com",
        "site": "https://ornek.com/",
        "need": "Teklif toplama süreci elle yürüyor, otomatikleştirmek istiyoruz.",
    }
    return Lead(**{**values, **overrides})


class FakeStore:
    def __init__(self, lead=None, done=(), claimable=True, fail_on=None):
        self.lead, self.done, self.claimable, self.fail_on = lead, set(done), claimable, fail_on
        self.calls, self.run_status = [], None

    def _rec(self, name, *args):
        self.calls.append((name, *args))
        if self.fail_on == name:
            raise ConnectionError("db down")

    def claim_run(self, run_id):
        self._rec("claim_run", run_id)
        claimed, self.claimable = self.claimable, False
        return claimed

    def release_run(self, run_id):
        self._rec("release_run", run_id)

    def mark_running(self, run_id):
        self._rec("mark_running", run_id)

    def finish_run(self, run_id, status, error=None):
        self._rec("finish_run", run_id, status, error)
        self.run_status = (status, error)

    def load_lead(self, run_id):
        self._rec("load_lead", run_id)
        return self.lead

    def succeeded_agents(self, run_id):
        return set(self.done)

    def start_step(self, run_id, agent):
        self._rec("start_step", run_id, agent)

    def finish_step(self, run_id, agent, result):
        self._rec("finish_step", run_id, agent, result.status, result.error)

    def save_pages(self, run_id, pages):
        self._rec("save_pages", run_id, len(pages))


class StubAgent:
    def __init__(self, name, result=None, critical=False, raises=None):
        self.name, self.critical, self.raises = name, critical, raises
        self.result = result or StepResult("succeeded")
        self.ran = False

    def run(self, ctx):
        self.ran = True
        if self.raises:
            raise self.raises
        return self.result
