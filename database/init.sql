-- Runs automatically the first time the database volume is initialised.
CREATE TABLE IF NOT EXISTS students (
    id          SERIAL PRIMARY KEY,
    full_name   VARCHAR(100) NOT NULL,
    reg_no      VARCHAR(20)  NOT NULL UNIQUE,
    email       VARCHAR(120) NOT NULL UNIQUE,
    phone       VARCHAR(20)  NOT NULL,
    department  VARCHAR(60)  NOT NULL,
    semester    INTEGER      NOT NULL CHECK (semester BETWEEN 1 AND 8),
    gender      VARCHAR(10)  NOT NULL,
    dob         DATE         NOT NULL,
    address     VARCHAR(255) NOT NULL DEFAULT '',
    created_at  TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

-- Accounts that can log in to the application (passwords are stored hashed)
CREATE TABLE IF NOT EXISTS users (
    id            SERIAL PRIMARY KEY,
    full_name     VARCHAR(100) NOT NULL,
    email         VARCHAR(120) NOT NULL UNIQUE,
    password_hash VARCHAR(200) NOT NULL,
    created_at    TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

-- Sample rows so the list is not empty on first start
INSERT INTO students (full_name, reg_no, email, phone, department, semester, gender, dob, address)
VALUES
    ('Ayesha Malik', 'FA23-BCS-014', 'ayesha.malik@example.com', '03001234567', 'Computer Science',     6, 'Female', '2004-03-18', 'Johar Town, Lahore'),
    ('Hamza Tariq',  'FA23-BSE-027', 'hamza.tariq@example.com',  '03219876543', 'Software Engineering', 6, 'Male',   '2003-11-02', 'Model Town, Lahore')
ON CONFLICT DO NOTHING;
