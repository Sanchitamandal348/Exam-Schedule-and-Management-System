-- Create Database
CREATE DATABASE IF NOT EXISTS exam_scheduler;
USE exam_scheduler;

-- 1. Users Table (Authentication)
CREATE TABLE IF NOT EXISTS users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    username VARCHAR(100) UNIQUE NULL,
    email VARCHAR(150) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    role ENUM('admin', 'student') NOT NULL,
    student_id VARCHAR(50) NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- 2. Students Table
CREATE TABLE IF NOT EXISTS students (
    id VARCHAR(50) PRIMARY KEY, -- e.g. STU0001
    roll_number VARCHAR(50) UNIQUE NOT NULL,
    name VARCHAR(150) NOT NULL,
    department VARCHAR(100) NOT NULL,
    semester VARCHAR(50) NOT NULL,
    section VARCHAR(50) NOT NULL,
    email VARCHAR(150) UNIQUE NOT NULL,
    phone VARCHAR(50) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- 3. Faculty Table
CREATE TABLE IF NOT EXISTS faculty (
    id VARCHAR(50) PRIMARY KEY, -- e.g. FAC0001
    name VARCHAR(150) NOT NULL,
    department VARCHAR(100) NOT NULL,
    designation VARCHAR(100) NOT NULL,
    email VARCHAR(150) UNIQUE NOT NULL,
    phone VARCHAR(50) NOT NULL,
    available_days TEXT NOT NULL, -- Comma separated: e.g. "Mon,Tue,Wed"
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- 4. Subjects Table
CREATE TABLE IF NOT EXISTS subjects (
    code VARCHAR(50) PRIMARY KEY, -- e.g. CS101
    name VARCHAR(150) NOT NULL,
    department VARCHAR(100) NOT NULL,
    semester VARCHAR(50) NOT NULL,
    credits INT NOT NULL DEFAULT 3,
    duration_mins INT NOT NULL DEFAULT 180,
    assigned_faculty_id VARCHAR(50) NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (assigned_faculty_id) REFERENCES faculty(id) ON DELETE SET NULL
);

-- 5. Halls Table
CREATE TABLE IF NOT EXISTS halls (
    number VARCHAR(50) PRIMARY KEY, -- e.g. H101
    capacity INT NOT NULL DEFAULT 0,
    floor INT NOT NULL DEFAULT 0,
    is_available BOOLEAN NOT NULL DEFAULT TRUE,
    facilities TEXT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- 6. Exams Table
CREATE TABLE IF NOT EXISTS exams (
    id VARCHAR(50) PRIMARY KEY, -- e.g. EXM0001
    subject_code VARCHAR(50) NOT NULL,
    department VARCHAR(100) NOT NULL,
    semester VARCHAR(50) NOT NULL,
    date VARCHAR(50) NOT NULL, -- DD-MM-YYYY format preserved
    time VARCHAR(50) NOT NULL, -- HH:MM format preserved
    duration_mins INT NOT NULL DEFAULT 180,
    hall_number VARCHAR(50) NOT NULL,
    invigilator_id VARCHAR(50) NULL,
    status ENUM('SCHEDULED', 'COMPLETED', 'CANCELLED') NOT NULL DEFAULT 'SCHEDULED',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (subject_code) REFERENCES subjects(code) ON DELETE CASCADE,
    FOREIGN KEY (hall_number) REFERENCES halls(number) ON DELETE CASCADE,
    FOREIGN KEY (invigilator_id) REFERENCES faculty(id) ON DELETE SET NULL
);

-- 7. Seat Arrangements Table
CREATE TABLE IF NOT EXISTS seat_arrangements (
    id INT AUTO_INCREMENT PRIMARY KEY,
    exam_id VARCHAR(50) NOT NULL,
    seat_number VARCHAR(50) NOT NULL,
    student_id VARCHAR(50) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    UNIQUE KEY uq_exam_student (exam_id, student_id),
    FOREIGN KEY (exam_id) REFERENCES exams(id) ON DELETE CASCADE,
    FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE
);

-- 8. Notifications Table
CREATE TABLE IF NOT EXISTS notifications (
    id VARCHAR(50) PRIMARY KEY, -- e.g. N0001
    type VARCHAR(100) NOT NULL,
    message TEXT NOT NULL,
    timestamp DATETIME NOT NULL,
    is_read BOOLEAN NOT NULL DEFAULT FALSE
);

-- 9. Settings Table
CREATE TABLE IF NOT EXISTS settings (
    `key` VARCHAR(100) PRIMARY KEY,
    `value` TEXT NULL
);

-- Seed Sample Data

-- Seed Faculty
INSERT IGNORE INTO faculty (id, name, department, designation, email, phone, available_days) VALUES 
('FAC0001', 'Dr. Alan Turing', 'Computer Science', 'Professor', 'turing@university.edu', '123-456-7890', 'Mon,Tue,Wed,Thu,Fri'),
('FAC0002', 'Dr. Grace Hopper', 'Computer Science', 'Associate Professor', 'hopper@university.edu', '123-456-7891', 'Mon,Tue,Wed,Fri'),
('FAC0003', 'Prof. Richard Feynman', 'Physics', 'Professor', 'feynman@university.edu', '123-456-7892', 'Tue,Wed,Thu'),
('FAC0004', 'Dr. Marie Curie', 'Chemistry', 'Professor', 'curie@university.edu', '123-456-7893', 'Mon,Wed,Fri'),
('FAC0005', 'Prof. Ada Lovelace', 'Computer Science', 'Lecturer', 'lovelace@university.edu', '123-456-7894', 'Mon,Tue,Thu,Fri');

-- Seed Subjects
INSERT IGNORE INTO subjects (code, name, department, semester, credits, duration_mins, assigned_faculty_id) VALUES 
('CS101', 'Introduction to Programming', 'Computer Science', '1', 4, 180, 'FAC0001'),
('CS201', 'Data Structures & Algorithms', 'Computer Science', '3', 4, 180, 'FAC0002'),
('CS301', 'Database Management Systems', 'Computer Science', '5', 3, 120, 'FAC0005'),
('PHY101', 'Classical Mechanics', 'Physics', '1', 3, 180, 'FAC0003'),
('CHM101', 'General Chemistry', 'Chemistry', '1', 3, 180, 'FAC0004'),
('CS401', 'Artificial Intelligence', 'Computer Science', '7', 4, 180, 'FAC0001');

-- Seed Halls
INSERT IGNORE INTO halls (number, capacity, floor, is_available, facilities) VALUES 
('H101', 30, 1, TRUE, 'AC, Projector, CCTV'),
('H102', 40, 1, TRUE, 'Projector, CCTV'),
('H201', 25, 2, TRUE, 'AC, Projector'),
('H202', 60, 2, TRUE, 'AC, Projector, Audio System, CCTV'),
('H301', 15, 3, FALSE, 'Projector (Maintenance)');

-- Seed Students
-- Note: Passwords will be rolls (e.g. STU202601) and gets registered with hashed forms in Node backend
INSERT IGNORE INTO students (id, roll_number, name, department, semester, section, email, phone) VALUES 
('STU0001', 'CS26001', 'Alice Johnson', 'Computer Science', '3', 'A', 'alice@student.edu', '555-0101'),
('STU0002', 'CS26002', 'Bob Smith', 'Computer Science', '3', 'A', 'bob@student.edu', '555-0102'),
('STU0003', 'CS26003', 'Charlie Brown', 'Computer Science', '3', 'B', 'charlie@student.edu', '555-0103'),
('STU0004', 'PHY26001', 'David Miller', 'Physics', '1', 'A', 'david@student.edu', '555-0104'),
('STU0005', 'CHM26001', 'Emma Wilson', 'Chemistry', '1', 'A', 'emma@student.edu', '555-0105'),
('STU0006', 'CS26004', 'Frank Castle', 'Computer Science', '1', 'A', 'frank@student.edu', '555-0106'),
('STU0007', 'CS26005', 'Grace Kelly', 'Computer Science', '5', 'A', 'grace@student.edu', '555-0107'),
('STU0008', 'CS26006', 'Henry Cavill', 'Computer Science', '7', 'A', 'henry@student.edu', '555-0108'),
('STU0009', 'CS26007', 'Ivy League', 'Computer Science', '3', 'B', 'ivy@student.edu', '555-0109'),
('STU0010', 'CS26008', 'Jack Reacher', 'Computer Science', '3', 'A', 'jack@student.edu', '555-0110');

-- Seed Notifications
INSERT IGNORE INTO notifications (id, type, message, timestamp, is_read) VALUES 
('N0001', 'SYSTEM', 'Welcome to the ExamMaster Pro web dashboard.', NOW(), FALSE);
