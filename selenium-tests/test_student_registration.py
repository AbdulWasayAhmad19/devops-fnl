"""Selenium test cases for the Student Registration Form application.

Run (app must be up first):
    pytest -v --html=report.html --self-contained-html
"""
import time

from selenium.webdriver.common.by import By
from selenium.webdriver.support import expected_conditions as EC
from selenium.webdriver.support.ui import Select, WebDriverWait

TIMEOUT = 10


def wait(driver):
    return WebDriverWait(driver, TIMEOUT)


def unique_student():
    """Builds a student whose reg. no and email are unique for this run."""
    stamp = int(time.time() * 1000)
    return {
        "full_name": "Selenium Tester",
        "reg_no": f"SP25-TST-{stamp % 1000:03d}",
        "email": f"selenium{stamp}@example.com",
        "phone": "03001234567",
        "department": "Computer Science",
        "semester": "6",
        "gender": "Male",
        "dob": "2004-05-10",
        "address": "Lahore",
    }


def fill_form(driver, student):
    for field in ("full_name", "reg_no", "email", "phone", "address"):
        element = driver.find_element(By.ID, field)
        element.clear()
        element.send_keys(student[field])
    for field in ("department", "semester", "gender"):
        Select(driver.find_element(By.ID, field)).select_by_visible_text(student[field])
    # Setting the value directly avoids locale-dependent typing in the date picker
    driver.execute_script(
        "document.getElementById('dob').value = arguments[0];", student["dob"]
    )


def register(driver, base_url, student):
    driver.get(base_url)
    fill_form(driver, student)
    driver.find_element(By.ID, "submit-btn").click()
    message = wait(driver).until(
        EC.visibility_of_element_located((By.CSS_SELECTOR, "#form-message.success"))
    )
    return message.text


def row_locator(reg_no):
    return (By.CSS_SELECTOR, f"#students-body tr[data-reg-no='{reg_no}']")


# ---------- Test case 1: homepage loads ----------
def test_homepage_loads(driver, base_url):
    driver.get(base_url)

    assert "Student Registration" in driver.title
    assert driver.find_element(By.ID, "page-title").text == "Student Registration"
    assert driver.find_element(By.ID, "student-form").is_displayed()
    assert driver.find_element(By.ID, "submit-btn").is_enabled()


# ---------- Test case 2: frontend-to-backend API response ----------
def test_frontend_reaches_backend_and_database(driver, base_url):
    driver.get(base_url)

    # The header badge is filled from GET /api/health through the nginx proxy
    wait(driver).until(
        EC.text_to_be_present_in_element((By.ID, "api-status"), "DB connected")
    )

    # Calling the API from the page proves the browser -> backend -> database path
    health = driver.execute_async_script(
        "const done = arguments[arguments.length - 1];"
        "fetch('/api/health').then(r => r.json()).then(done);"
    )
    assert health == {"status": "ok", "database": "connected"}


# ---------- Test case 3: form validation ----------
def test_empty_form_shows_validation_errors(driver, base_url):
    driver.get(base_url)
    driver.find_element(By.ID, "submit-btn").click()

    message = wait(driver).until(
        EC.visibility_of_element_located((By.CSS_SELECTOR, "#form-message.failure"))
    )
    assert "fix the highlighted fields" in message.text
    assert "at least 3 characters" in driver.find_element(By.ID, "error-full_name").text
    assert "FA23-BCS-001" in driver.find_element(By.ID, "error-reg_no").text
    assert "valid email" in driver.find_element(By.ID, "error-email").text


def test_invalid_email_is_rejected(driver, base_url):
    student = unique_student()
    student["email"] = "not-an-email"

    driver.get(base_url)
    fill_form(driver, student)
    driver.find_element(By.ID, "submit-btn").click()

    wait(driver).until(
        EC.text_to_be_present_in_element((By.ID, "error-email"), "valid email")
    )
    assert driver.find_element(By.ID, "error-full_name").text == ""


# ---------- Test case 4: register a student (form -> API -> database) ----------
def test_register_student_appears_in_list(driver, base_url):
    student = unique_student()

    message = register(driver, base_url, student)
    assert student["reg_no"] in message
    assert "registered successfully" in message

    driver.find_element(By.ID, "nav-students").click()
    row = wait(driver).until(EC.visibility_of_element_located(row_locator(student["reg_no"])))
    assert student["full_name"] in row.text
    assert student["email"] in row.text

    # Clean up so repeated runs do not fill the database
    row.find_element(By.CSS_SELECTOR, ".delete-btn").click()
    wait(driver).until(EC.alert_is_present()).accept()
    wait(driver).until(EC.invisibility_of_element_located(row_locator(student["reg_no"])))


# ---------- Test case 5: navigation and button behaviour ----------
def test_navigation_between_views(driver, base_url):
    driver.get(base_url)

    driver.find_element(By.ID, "nav-students").click()
    wait(driver).until(EC.visibility_of_element_located((By.ID, "students-section")))
    assert not driver.find_element(By.ID, "register-section").is_displayed()
    assert driver.current_url.endswith("#students")

    driver.find_element(By.ID, "nav-register").click()
    wait(driver).until(EC.visibility_of_element_located((By.ID, "register-section")))
    assert not driver.find_element(By.ID, "students-section").is_displayed()


def test_delete_button_removes_student(driver, base_url):
    student = unique_student()
    register(driver, base_url, student)

    driver.find_element(By.ID, "nav-students").click()
    row = wait(driver).until(EC.visibility_of_element_located(row_locator(student["reg_no"])))
    row.find_element(By.CSS_SELECTOR, ".delete-btn").click()
    wait(driver).until(EC.alert_is_present()).accept()

    wait(driver).until(EC.invisibility_of_element_located(row_locator(student["reg_no"])))
    list_message = driver.find_element(By.ID, "list-message").text
    assert "deleted" in list_message
