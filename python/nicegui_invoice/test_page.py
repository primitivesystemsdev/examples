"""Use NiceGUI's in-process user. No web server or browser is needed."""

from nicegui.testing import user_simulation

from first_worker.app_jobs.jobs import Jobs

from invoice import report_page
from match import CASES, read, save, work


async def test_reopen(tmp_path):
    database = tmp_path / "queue.db"
    Jobs(database).init()

    async with user_simulation(report_page(database, "north")) as user:
        await user.open("/")
        await user.should_see("No saved request")
        assert read(database, CASES["north"]) is None
        user.find("Save request").click()
        await user.should_see("Request saved")
        await user.should_not_see("Save request")
        await user.should_not_see("Download CSV")

    assert work(database, CASES["north"])
    async with user_simulation(report_page(database, "south")) as user:
        await user.open("/")
        await user.should_see("No saved request")
        await user.should_not_see("Download CSV")
        assert read(database, CASES["south"]) is None

    async with user_simulation(report_page(database, "north")) as user:
        await user.open("/")
        await user.should_see("Minimum match · 2 invoices")
        user.find("Download CSV").click()
        response = await user.download.next(timeout=3)
        assert response.content.endswith(b"\r\n7,125,50 75 35,2\r\n")
        await user.should_not_see("Save request")


async def test_check_on_an_open_page(tmp_path):
    database = tmp_path / "queue.db"
    Jobs(database).init()
    save(database, CASES["south"])

    async with user_simulation(report_page(database, "south")) as user:
        await user.open("/")
        await user.should_see("Request saved")
        assert work(database, CASES["south"])
        user.find("Check again").click()
        await user.should_see("Minimum match · 3 invoices")
        await user.should_see("Download CSV")

        # Losing the queue after the page loaded must withhold the file.
        database.rename(tmp_path / "original.db")
        user.find("Download CSV").click()
        await user.should_see("Receipt unavailable")
        await user.should_not_see("Save request")
        await user.should_not_see("Download CSV")
        assert not user.download.http_responses
        assert not database.exists()
