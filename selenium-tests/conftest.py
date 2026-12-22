import os

import pytest
from selenium import webdriver

# Docker Compose serves the app on 3000; for Kubernetes use
#   $env:BASE_URL = "http://localhost:30080"
BASE_URL = os.environ.get("BASE_URL", "http://localhost:3000").rstrip("/")


@pytest.fixture(scope="session")
def base_url():
    return BASE_URL


@pytest.fixture()
def driver():
    options = webdriver.ChromeOptions()
    # Set HEADLESS=0 to watch the browser while the tests run
    if os.environ.get("HEADLESS", "1") != "0":
        options.add_argument("--headless=new")
    options.add_argument("--window-size=1366,900")
    options.add_argument("--no-sandbox")
    options.add_argument("--disable-dev-shm-usage")

    # Selenium Manager downloads the matching ChromeDriver automatically
    browser = webdriver.Chrome(options=options)
    yield browser
    browser.quit()
