#include "Subject.h"
#include "FileManager.h"
#include <iostream>
#include <algorithm>
#include <iomanip>

std::string Subject::serialize() const {
    return subjectCode + "|" + subjectName + "|" + department + "|" + semester + "|" +
           std::to_string(credits) + "|" + std::to_string(examDurationMins) + "|" + assignedFacultyId;
}

Subject Subject::deserialize(const std::string& line) {
    auto parts = Utils::split(line, '|');
    Subject s;
    if (parts.size() >= 7) {
        s.subjectCode     = parts[0]; s.subjectName = parts[1];
        s.department      = parts[2]; s.semester    = parts[3];
        try { s.credits           = std::stoi(parts[4]); } catch(...) { s.credits = 3; }
        try { s.examDurationMins  = std::stoi(parts[5]); } catch(...) { s.examDurationMins = 180; }
        s.assignedFacultyId = parts[6];
    }
    return s;
}

SubjectManager::SubjectManager() {}

std::vector<Subject> SubjectManager::loadAll() const {
    std::vector<Subject> list;
    for (auto& line : FileManager::loadLines(FILE_SUBJECTS))
        list.push_back(Subject::deserialize(line));
    return list;
}

bool SubjectManager::saveAll(const std::vector<Subject>& list) const {
    std::vector<std::string> lines;
    for (auto& s : list) lines.push_back(s.serialize());
    return FileManager::saveLines(FILE_SUBJECTS, lines);
}

Subject SubjectManager::findByCode(const std::string& code) const {
    for (auto& s : loadAll()) if (s.subjectCode == code) return s;
    return Subject{};
}

std::vector<Subject> SubjectManager::findByDeptSem(const std::string& dept, const std::string& sem) const {
    std::vector<Subject> result;
    for (auto& s : loadAll())
        if (Utils::toLower(s.department) == Utils::toLower(dept) && s.semester == sem)
            result.push_back(s);
    return result;
}

int SubjectManager::getTotalCount() const { return (int)loadAll().size(); }

void SubjectManager::printSubjectTable(const std::vector<Subject>& list) const {
    if (list.empty()) { Utils::printWarning("No subjects found."); return; }
    std::vector<Utils::Column> cols = {
        {"Code",10}, {"Subject Name",24}, {"Department",14},
        {"Sem",5}, {"Credits",7,true}, {"Duration(min)",13,true}
    };
    Utils::printTableHeader(cols);
    for (auto& s : list) {
        Utils::printTableRow({s.subjectCode, s.subjectName, s.department,
            s.semester, std::to_string(s.credits), std::to_string(s.examDurationMins)}, cols);
    }
    Utils::printTableFooter(cols);
    Utils::setColor(CLR_DARK_GRAY);
    std::cout << "  Total: " << list.size() << " subject(s)\n";
    Utils::resetColor();
}

void SubjectManager::menu(const std::vector<std::string>& breadcrumb) {
    while (true) {
        Utils::clearScreen();
        auto bc = breadcrumb; bc.push_back("Subject Management");
        Utils::printBreadcrumb(bc);
        Utils::printHeader("  SUBJECT MANAGEMENT MODULE", 62);
        Utils::setColor(CLR_WHITE);
        std::cout << "\n    [1]  Add Subject\n    [2]  Edit Subject\n    [3]  Delete Subject\n"
                     "    [4]  Search Subject\n    [5]  View All Subjects\n    [0]  Back\n\n";
        int ch = Utils::getMenuChoice("  Enter choice: ", 0, 5);
        switch (ch) {
            case 1: addSubject();    break;
            case 2: editSubject();   break;
            case 3: deleteSubject(); break;
            case 4: searchSubject(); break;
            case 5: viewAllSubjects(); break;
            case 0: return;
        }
    }
}

void SubjectManager::addSubject() {
    Utils::clearScreen();
    Utils::printHeader("  ADD NEW SUBJECT", 62);
    std::cout << "\n";
    auto list = loadAll();
    Subject s;
    while (true) {
        s.subjectCode = Utils::toUpper(Utils::getString("  Subject Code     : "));
        bool found = false;
        for (auto& x : list) if (x.subjectCode == s.subjectCode) { found = true; break; }
        if (found) Utils::printError("Subject code already exists.");
        else break;
    }
    s.subjectName   = Utils::getString("  Subject Name    : ");
    s.department    = Utils::getString("  Department      : ");
    s.semester      = Utils::getString("  Semester        : ");
    s.credits       = Utils::getInt("  Credits (1-6)   : ", 1, 6);
    s.examDurationMins = Utils::getInt("  Exam Duration (mins): ", 30, 300);
    s.assignedFacultyId = Utils::getString("  Faculty ID (blank=none): ", true);

    if (Utils::getConfirmation("  Save subject?")) {
        list.push_back(s);
        if (saveAll(list)) Utils::printSuccess("Subject \"" + s.subjectName + "\" added.");
        else Utils::printError("Failed to save.");
    } else Utils::printWarning("Cancelled.");
    Utils::pauseForEnter();
}

void SubjectManager::editSubject() {
    Utils::clearScreen();
    Utils::printHeader("  EDIT SUBJECT", 62);
    std::cout << "\n";
    std::string code = Utils::toUpper(Utils::getString("  Enter Subject Code: "));
    auto list = loadAll();
    int idx = -1;
    for (int i = 0; i < (int)list.size(); i++) if (list[i].subjectCode == code) { idx = i; break; }
    if (idx == -1) { Utils::printError("Subject not found."); Utils::pauseForEnter(); return; }
    Subject& s = list[idx];
    Utils::setColor(CLR_YELLOW);
    std::cout << "\n  Editing: " << s.subjectName << "\n\n";
    Utils::resetColor();
    auto edit = [](const std::string& prompt, const std::string& current) {
        Utils::setColor(CLR_GRAY);
        std::cout << "  " << prompt << " [" << current << "]: ";
        Utils::setColor(CLR_WHITE);
        std::string v; std::getline(std::cin, v); v = Utils::trim(v);
        return v.empty() ? current : v;
    };
    s.subjectName   = edit("Subject Name ", s.subjectName);
    s.department    = edit("Department   ", s.department);
    s.semester      = edit("Semester     ", s.semester);
    s.assignedFacultyId = edit("Faculty ID   ", s.assignedFacultyId);
    if (Utils::getConfirmation("  Save changes?")) {
        if (saveAll(list)) Utils::printSuccess("Subject updated.");
        else Utils::printError("Failed.");
    }
    Utils::pauseForEnter();
}

void SubjectManager::deleteSubject() {
    Utils::clearScreen();
    Utils::printHeader("  DELETE SUBJECT", 62);
    std::cout << "\n";
    std::string code = Utils::toUpper(Utils::getString("  Enter Subject Code: "));
    auto list = loadAll();
    int idx = -1;
    for (int i = 0; i < (int)list.size(); i++) if (list[i].subjectCode == code) { idx = i; break; }
    if (idx == -1) { Utils::printError("Subject not found."); Utils::pauseForEnter(); return; }
    Utils::setColor(CLR_YELLOW);
    std::cout << "\n  Subject: " << list[idx].subjectName << " | Code: " << list[idx].subjectCode << "\n";
    Utils::resetColor();
    if (Utils::getConfirmation("  Delete?")) {
        list.erase(list.begin() + idx);
        if (saveAll(list)) Utils::printSuccess("Subject deleted.");
        else Utils::printError("Failed.");
    }
    Utils::pauseForEnter();
}

void SubjectManager::searchSubject() {
    Utils::clearScreen();
    Utils::printHeader("  SEARCH SUBJECT", 62);
    std::cout << "\n    [1] Code  [2] Name  [3] Department  [4] Semester\n\n";
    int ch = Utils::getMenuChoice("  Search by: ", 1, 4);
    std::string query = Utils::getString("  Search term: ");
    auto all = loadAll();
    std::vector<Subject> results;
    for (auto& s : all) {
        bool match = false;
        switch (ch) {
            case 1: match = Utils::containsIgnoreCase(s.subjectCode, query); break;
            case 2: match = Utils::containsIgnoreCase(s.subjectName, query); break;
            case 3: match = Utils::containsIgnoreCase(s.department, query); break;
            case 4: match = s.semester == query; break;
        }
        if (match) results.push_back(s);
    }
    std::cout << "\n";
    printSubjectTable(results);
    Utils::pauseForEnter();
}

void SubjectManager::viewAllSubjects() {
    Utils::clearScreen();
    Utils::printHeader("  ALL SUBJECTS", 62);
    std::cout << "\n";
    auto list = loadAll();
    std::sort(list.begin(), list.end(), [](auto& a, auto& b){ return a.subjectCode < b.subjectCode; });
    printSubjectTable(list);
    Utils::pauseForEnter();
}