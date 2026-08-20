#include "Student.h"
#include "FileManager.h"
#include <iostream>
#include <sstream>
#include <algorithm>

std::string Student::serialize() const {
    return studentId + "|" + rollNumber + "|" + name + "|" + department + "|" +
           semester + "|" + section + "|" + email + "|" + phone + "|" + password;
}

Student Student::deserialize(const std::string& line) {
    auto parts = Utils::split(line, '|');
    Student s;
    if (parts.size() >= 9) {
        s.studentId  = parts[0]; s.rollNumber = parts[1];
        s.name       = parts[2]; s.department = parts[3];
        s.semester   = parts[4]; s.section    = parts[5];
        s.email      = parts[6]; s.phone      = parts[7];
        s.password   = parts[8];
    }
    return s;
}

StudentManager::StudentManager() {}

std::vector<Student> StudentManager::loadAll() const {
    std::vector<Student> list;
    for (auto& line : FileManager::loadLines(FILE_STUDENTS))
        list.push_back(Student::deserialize(line));
    return list;
}

bool StudentManager::saveAll(const std::vector<Student>& students) const {
    std::vector<std::string> lines;
    for (auto& s : students) lines.push_back(s.serialize());
    return FileManager::saveLines(FILE_STUDENTS, lines);
}

Student StudentManager::findById(const std::string& id) const {
    for (auto& s : loadAll()) if (s.studentId == id) return s;
    return Student{};
}

Student StudentManager::findByRoll(const std::string& roll) const {
    for (auto& s : loadAll()) if (s.rollNumber == roll) return s;
    return Student{};
}

std::vector<Student> StudentManager::findByDeptSem(const std::string& dept, const std::string& sem) const {
    std::vector<Student> result;
    for (auto& s : loadAll())
        if (Utils::toLower(s.department) == Utils::toLower(dept) &&
            s.semester == sem) result.push_back(s);
    return result;
}

int StudentManager::getTotalCount() const { return (int)loadAll().size(); }

std::string StudentManager::nextId() const {
    auto all = loadAll();
    int maxNum = 0;
    for (auto& s : all) {
        try {
            int n = std::stoi(s.studentId.substr(3));
            if (n > maxNum) maxNum = n;
        } catch (...) {}
    }
    return Utils::generateId("STU", maxNum + 1);
}

bool StudentManager::idExists(const std::string& id, const std::vector<Student>& students) const {
    for (auto& s : students) if (s.studentId == id) return true;
    return false;
}
bool StudentManager::rollExists(const std::string& roll, const std::vector<Student>& students, const std::string& excludeId) const {
    for (auto& s : students) if (s.rollNumber == roll && s.studentId != excludeId) return true;
    return false;
}
bool StudentManager::emailExists(const std::string& email, const std::vector<Student>& students, const std::string& excludeId) const {
    for (auto& s : students) if (s.email == email && s.studentId != excludeId) return true;
    return false;
}

void StudentManager::printStudentTable(const std::vector<Student>& students) const {
    if (students.empty()) {
        Utils::printWarning("No students found.");
        return;
    }
    std::vector<Utils::Column> cols = {
        {"ID",         8},
        {"Roll No",   12},
        {"Name",      22},
        {"Dept",      12},
        {"Sem",        5},
        {"Sec",        5},
        {"Email",     24}
    };
    Utils::printTableHeader(cols);
    for (auto& s : students) {
        Utils::printTableRow({s.studentId, s.rollNumber, s.name,
            s.department, s.semester, s.section, s.email}, cols);
    }
    Utils::printTableFooter(cols);
    Utils::setColor(CLR_DARK_GRAY);
    std::cout << "  Total: " << students.size() << " student(s)\n";
    Utils::resetColor();
}

void StudentManager::menu(const std::vector<std::string>& breadcrumb) {
    while (true) {
        Utils::clearScreen();
        auto bc = breadcrumb;
        bc.push_back("Student Management");
        Utils::printBreadcrumb(bc);
        Utils::printHeader("  STUDENT MANAGEMENT MODULE", 62);
        Utils::setColor(CLR_WHITE);
        std::cout << "\n    [1]  Add Student\n"
                     "    [2]  Edit Student\n"
                     "    [3]  Delete Student\n"
                     "    [4]  Search Student\n"
                     "    [5]  View All Students\n"
                     "    [0]  Back\n\n";
        int ch = Utils::getMenuChoice("  Enter choice: ", 0, 5);
        switch (ch) {
            case 1: addStudent();    break;
            case 2: editStudent();   break;
            case 3: deleteStudent(); break;
            case 4: searchStudent(); break;
            case 5: viewAllStudents(); break;
            case 0: return;
        }
    }
}

void StudentManager::addStudent() {
    Utils::clearScreen();
    Utils::printHeader("  ADD NEW STUDENT", 62);
    std::cout << "\n";

    auto students = loadAll();
    Student s;
    s.studentId = nextId();

    Utils::setColor(CLR_DARK_GRAY);
    std::cout << "  Auto-generated ID: ";
    Utils::setColor(CLR_YELLOW);
    std::cout << s.studentId << "\n\n";
    Utils::resetColor();

    while (true) {
        s.rollNumber = Utils::getString("  Roll Number     : ");
        if (rollExists(s.rollNumber, students)) {
            Utils::printError("Roll number already exists. Try again.");
        } else break;
    }
    s.name       = Utils::getString("  Full Name       : ");
    s.department = Utils::getString("  Department      : ");
    s.semester   = Utils::getString("  Semester (1-8)  : ");
    s.section    = Utils::getString("  Section         : ");

    while (true) {
        s.email = Utils::getString("  Email           : ");
        if (!Utils::isValidEmail(s.email)) {
            Utils::printError("Invalid email format. Please try again.");
        } else if (emailExists(s.email, students)) {
            Utils::printError("Email already registered.");
        } else break;
    }
    while (true) {
        s.phone = Utils::getString("  Phone Number    : ");
        if (!Utils::isValidPhone(s.phone)) Utils::printError("Invalid phone number.");
        else break;
    }
    s.password = Utils::getPassword("  Password        : ");
    if (s.password.empty()) s.password = s.rollNumber;

    if (Utils::getConfirmation("  Save this student?")) {
        students.push_back(s);
        if (saveAll(students)) {
            Utils::printSuccess("Student \"" + s.name + "\" added successfully. ID: " + s.studentId);
        } else {
            Utils::printError("Failed to save student data.");
        }
    } else {
        Utils::printWarning("Operation cancelled.");
    }
    Utils::pauseForEnter();
}

void StudentManager::editStudent() {
    Utils::clearScreen();
    Utils::printHeader("  EDIT STUDENT", 62);
    std::cout << "\n";
    std::string sid = Utils::getString("  Enter Student ID to edit: ");
    auto students = loadAll();
    int idx = -1;
    for (int i = 0; i < (int)students.size(); i++) {
        if (students[i].studentId == sid) { idx = i; break; }
    }
    if (idx == -1) { Utils::printError("Student ID not found."); Utils::pauseForEnter(); return; }

    Student& s = students[idx];
    Utils::setColor(CLR_YELLOW);
    std::cout << "\n  Editing: " << s.name << " (" << s.studentId << ")\n";
    Utils::setColor(CLR_DARK_GRAY);
    std::cout << "  (Press ENTER to keep current value)\n\n";
    Utils::resetColor();

    auto edit = [](const std::string& prompt, const std::string& current) {
        Utils::setColor(CLR_GRAY);
        std::cout << "  " << prompt << " [" << current << "]: ";
        Utils::setColor(CLR_WHITE);
        std::string v;
        std::getline(std::cin, v);
        v = Utils::trim(v);
        return v.empty() ? current : v;
    };

    s.rollNumber  = edit("Roll Number   ", s.rollNumber);
    s.name        = edit("Full Name     ", s.name);
    s.department  = edit("Department    ", s.department);
    s.semester    = edit("Semester      ", s.semester);
    s.section     = edit("Section       ", s.section);
    s.email       = edit("Email         ", s.email);
    s.phone       = edit("Phone         ", s.phone);

    std::string newPass = Utils::getPassword("  New Password (blank=keep): ");
    if (!newPass.empty()) s.password = newPass;

    if (Utils::getConfirmation("  Save changes?")) {
        if (saveAll(students)) Utils::printSuccess("Student updated successfully.");
        else Utils::printError("Failed to save.");
    } else Utils::printWarning("Edit cancelled.");
    Utils::pauseForEnter();
}

void StudentManager::deleteStudent() {
    Utils::clearScreen();
    Utils::printHeader("  DELETE STUDENT", 62);
    std::cout << "\n";
    std::string sid = Utils::getString("  Enter Student ID to delete: ");
    auto students = loadAll();
    int idx = -1;
    for (int i = 0; i < (int)students.size(); i++) {
        if (students[i].studentId == sid) { idx = i; break; }
    }
    if (idx == -1) { Utils::printError("Student ID not found."); Utils::pauseForEnter(); return; }

    Utils::setColor(CLR_YELLOW);
    std::cout << "\n  Student: " << students[idx].name << " | Roll: " << students[idx].rollNumber
              << " | Dept: " << students[idx].department << "\n";
    Utils::resetColor();

    if (Utils::getConfirmation("  Are you SURE you want to delete this student?")) {
        students.erase(students.begin() + idx);
        if (saveAll(students)) Utils::printSuccess("Student deleted successfully.");
        else Utils::printError("Failed to save.");
    } else Utils::printWarning("Delete cancelled.");
    Utils::pauseForEnter();
}

void StudentManager::searchStudent() {
    Utils::clearScreen();
    Utils::printHeader("  SEARCH STUDENT", 62);
    std::cout << "\n    [1] By ID\n    [2] By Roll Number\n    [3] By Name\n    [4] By Department\n    [5] By Semester\n\n";
    int ch = Utils::getMenuChoice("  Search by: ", 1, 5);
    std::string query = Utils::getString("  Enter search term: ");
    auto all = loadAll();
    std::vector<Student> results;
    for (auto& s : all) {
        bool match = false;
        switch (ch) {
            case 1: match = Utils::containsIgnoreCase(s.studentId, query); break;
            case 2: match = Utils::containsIgnoreCase(s.rollNumber, query); break;
            case 3: match = Utils::containsIgnoreCase(s.name, query); break;
            case 4: match = Utils::containsIgnoreCase(s.department, query); break;
            case 5: match = s.semester == query; break;
        }
        if (match) results.push_back(s);
    }
    std::cout << "\n";
    printStudentTable(results);
    Utils::pauseForEnter();
}

void StudentManager::viewAllStudents() {
    Utils::clearScreen();
    Utils::printHeader("  ALL STUDENTS", 62);
    std::cout << "\n    Sort by: [1] Name  [2] Roll No  [3] Department  [4] Semester\n\n";
    int sortBy = Utils::getMenuChoice("  Sort option: ", 1, 4);
    auto students = loadAll();
    switch (sortBy) {
        case 1: std::sort(students.begin(), students.end(), [](auto& a, auto& b){ return a.name < b.name; }); break;
        case 2: std::sort(students.begin(), students.end(), [](auto& a, auto& b){ return a.rollNumber < b.rollNumber; }); break;
        case 3: std::sort(students.begin(), students.end(), [](auto& a, auto& b){ return a.department < b.department; }); break;
        case 4: std::sort(students.begin(), students.end(), [](auto& a, auto& b){ return a.semester < b.semester; }); break;
    }
    std::cout << "\n";
    printStudentTable(students);
    Utils::pauseForEnter();
}

void StudentManager::viewStudent(const std::string& id) {
    auto s = findById(id);
    if (s.isEmpty()) { Utils::printError("Student not found."); return; }
    Utils::clearScreen();
    Utils::printHeader("  STUDENT PROFILE", 62);
    std::cout << "\n";
    auto row = [](const std::string& label, const std::string& val) {
        Utils::setColor(CLR_DARK_CYAN);
        std::cout << "  " << std::left << std::setw(20) << label;
        Utils::setColor(CLR_WHITE);
        std::cout << ": " << val << "\n";
        Utils::resetColor();
    };
    row("Student ID", s.studentId);
    row("Roll Number", s.rollNumber);
    row("Name", s.name);
    row("Department", s.department);
    row("Semester", s.semester);
    row("Section", s.section);
    row("Email", s.email);
    row("Phone", s.phone);
    Utils::pauseForEnter();
}