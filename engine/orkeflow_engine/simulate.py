"""Runs the real agents over one made-up lead, in memory, and prints each step. No Supabase, no Modal.

    python -m orkeflow_engine.simulate --name "Test Kullanıcı" --site example.com --need "Teklif maillerini elle giriyorum"
    python -m orkeflow_engine.simulate ... --live    # Scout crawls through Apify (APIFY_TOKEN, costs credits)
"""

import argparse
import os
import sys
import time
import uuid

from orkeflow_engine.agents.intake import Intake
from orkeflow_engine.agents.scout import Scout
from orkeflow_engine.models import Lead, Page
from orkeflow_engine.pipeline import run


class MemoryStore:
    """The store interface of db.SupabaseStore, kept in a dict for one simulated run."""

    def __init__(self, lead: Lead):
        self.lead, self.steps, self.pages, self.status, self.error = lead, {}, [], "queued", None

    def load_lead(self, run_id):
        return self.lead

    def mark_running(self, run_id):
        self.status = "running"

    def succeeded_agents(self, run_id):
        return {agent for agent, step in self.steps.items() if step["status"] == "succeeded"}

    def start_step(self, run_id, agent):
        self.steps[agent] = {"status": "running", "started": time.monotonic(), "error": None}

    def finish_step(self, run_id, agent, result):
        step = self.steps[agent]
        step.update(status=result.status, error=result.error, seconds=time.monotonic() - step["started"])

    def save_pages(self, run_id, pages):
        self.pages = list(pages)

    def finish_run(self, run_id, status, error=None):
        self.status, self.error = status, error


class SampleCrawler:
    """Offline stand-in for Apify: two fixed pages for whatever site is given."""

    def crawl(self, url, max_pages):
        pages = [
            Page(url, "Ana sayfa", "# Ana sayfa\nTeklif formu ve iletişim bilgileri."),
            Page(url.rstrip("/") + "/iletisim", "İletişim", "# İletişim\nTeklif için e-posta gönderin."),
        ]
        return pages[:max_pages]


def _site(value: str) -> str:
    value = value.strip()
    if not value:
        return ""
    return value if "://" in value else f"https://{value}/"


def simulate(name, email, site, need, crawler, out=print) -> str:
    store = MemoryStore(Lead(str(uuid.uuid4()), name, email, _site(site), need))
    out("Simülasyon (Supabase/Modal yok): gerçek Intake ve Scout ajanları bellekte çalışıyor.")
    status = run(str(uuid.uuid4()), store, [Intake(), Scout(crawler)])
    for agent, step in store.steps.items():
        error = f"  hata: {step['error']}" if step["error"] else ""
        out(f"  {agent:<8} {step['status']:<10} {step['seconds']:.2f} sn{error}")
    if store.pages:
        out(f"  taranan sayfa: {len(store.pages)}")
    out(f"Sonuç: {status}" + (f" ({store.error})" if store.error else ""))
    return status


def main(argv=None) -> int:
    parser = argparse.ArgumentParser(description="Orkeflow ajanlarını bellekte, örnek bir taleple çalıştırır.")
    parser.add_argument("--name", required=True)
    parser.add_argument("--email", default="test@orkeflow.test")
    parser.add_argument("--site", default="")
    parser.add_argument("--need", required=True)
    parser.add_argument("--live", action="store_true", help="Scout gerçek Apify taraması yapar")
    args = parser.parse_args(argv)
    crawler = SampleCrawler()
    if args.live:
        token = os.environ.get("APIFY_TOKEN")
        if not token:
            print("--live için APIFY_TOKEN gerekli.", file=sys.stderr)
            return 2
        from orkeflow_engine.apify_crawler import ApifyCrawler

        crawler = ApifyCrawler(token)
    return 0 if simulate(args.name, args.email, args.site, args.need, crawler) == "succeeded" else 1


if __name__ == "__main__":
    sys.exit(main())
