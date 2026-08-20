#include "Faculty.h"
#include "FileManager.h"
#include <iostream>
#include <algorithm>
#include <iomanip>

std::string Faculty::serialize() const {
    return facultyId + "|" + name + "|" + department + "|" + designation + "|" +
           email + "|" + phone + "|" +
           Utils::join(availableDays, ",") + "|" +
           Utils::join(assignedExamIds, ",");
}

Faculty Faculty::deserialize(const std::string& line) {
    auto parts = Utils::split(line, '|');
    Faculty f;
    if (parts.size() >= 8) {
        f.facultyId   = parts[0]; f.name       = parts[1];
        f.department  = parts[2]; f.designation= parts[3];
        f.email       = parts[4]; f.phone      = parts[5];
        if (!parts[6].empty()) f.availableDays  = Utils::split(parts[6], ',');
        if (!parts[7].empty()) f.assignedExamIds= Utils::split(parts[7], ',');
    }
    return f;
}

bool Faculty::isAvailableOn(const std::string& day) const {
    for (auto& d : availableDays)
        if (Utils::toLower(d) == Utils::toLower(day)) return true;
    return false;
}

FacultyManager::FacultyManager() {}

std::vector<Faculty> FacultyManager::loadAll() const {
    std::vector<Faculty> list;
    for (auto& line : FileManager::loadLines(FILE_FACULTY))
        list.push_back(Faculty::deserialize(line));
    return list;
}

bool FacultyManager::saveAll(const std::vector<Faculty>& list) const {
    std::vector<std::string> lines;
    for (auto& f : list) lines.push_back(f.serialize());
    return FileManager::saveLines(FILE_FACULTY, lines);
}

Faculty FacultyManager::findById(const std::string& id) const {
    for (auto& f : loadAll()) if (f.facultyId == id) return f;
    return Faculty{};
}

Faculty FacultyManager::findByName(const std::string& name) const {
    for (auto& f : loadAll())
        if (Utils::containsIgnoreCase(f.name, name)) return f;
    return Faculty{};
}

int FacultyManager::getTotalCount() const { return (int)loadAll().size(); }

std::string FacultyManager::nextId() const {
    auto all = loadAll();
    int maxNum = 0;
    for (auto& f : all) {
        try { int n = std::stoi(f.facultyId.substr(3)); if (n > maxNum) maxNum = n; } catch(...) {}
    }
    return Utils::generateId("FAC", maxNum + 1);
}

bool FacultyManager::assignExam(const std::string& facId, const std::string& examId) {
    auto list = loadAll();
    for (auto& f : list) {
        if (f.facultyId == facId) {
            if (std::find(f.assignedExamIds.begin(), f.assignedExamIds.end(), examId) == f.assignedExamIds.end())
                f.assignedExamIds.push_back(examId);
            return saveAll(list);
        }
    }
    return false;
}

bool FacultyManager::removeExam(const std::string& facId, const std::string& examId) {
    auto list = loadAll();
    for (auto& f : list) {
        if (f.facultyId == facId) {
            f.assignedExamIds.erase(
                std::remove(f.assignedExamIds.begin(), f.assignedExamIds.end(), examId),
                f.assignedExamIds.end());
            return saveAll(list);
        }
    }
    return false;
}

std::vector<Faculty> FacultyManager::getAvailableFaculty(const std::string& /*examId*/) const {
    auto list = loadAll();
    std::sort(list.begin(), list.end(), [](const Faculty& a, const Faculty& b){
        return a.getWorkload() < b.getWorkload();
    });
    return list;
}

void FacultyManager::printFacultyTable(const std::vector<Faculty>& list) const {
    if (list.empty()) { Utils::printWarning("No faculty found."); return; }
    std::vector<Utils::Column> cols = {
        {"ID",         8}, {"Name",       20}, {"Department", 14},
        {"Designation",16}, {"Email",      22}, {"Workload",   8, true}
    };
    Utils::printTableHeader(cols);
    for (auto& f : list) {
        Utils::printTableRow({f.facultyId, f.name, f.department, f.designation,
            f.email, std::to_string(f.getWorkload())}, cols);
    }
    Utils::printTableFooter(cols);
    Utils::setColor(CLR_DARK_GRAY);
    std::cout << "  Total: " << list.size() << " faculty member(s)\n";
    Utils::resetColor();
}

void FacultyManager::menu(const std::vector<std::string>& breadcrumb) {
    while (true) {
        Utils::clearScreen();
        auto bc = breadcrumb; bc.push_back("Faculty Management");
        Utils::printBreadcrumb(bc);
        Utils::printHeader("  FACULTY MANAGEMENT MODULE", 62);
        Utils::setColor(CLR_WHITE);
        std::cout << "\n    [1]  Add Faculty\n    [2]  Edit Faculty\n    [3]  Delete Faculty\n"
                     "    [4]  Search Faculty\n    [5]  View All Faculty\n    [0]  Back\n\n";
        int ch = Utils::getMenuChoice("  Enter choice: ", 0, 5);
        switch (ch) {
            case 1: addFaculty();    break;
            case 2: editFaculty();   break;
            case 3: deleteFaculty(); break;
            case 4: searchFaculty(); break;
            case 5: viewAllFaculty(); break;
            case 0: return;
        }
    }
}

void FacultyManager::addFaculty() {
    Utils::clearScreen();
    Utils::printHeader("  ADD NEW FACULTY", 62);
    std::cout << "\n";
    auto list = loadAll();
    Faculty f;
    f.facultyId = nextId();
    Utils::setColor(CLR_YELLOW);
    std::cout << "  Auto-generated ID: " << f.facultyId << "\n\n";
    Utils::resetColor();

    f.name        = Utils::getString("  Full Name       : ");
    f.department  = Utils::getString("  Department      : ");
    f.designation = Utils::getString("  Designation     : ");
    while (true) {
        f.email = Utils::getString("  Email           : ");
        if (!Utils::isValidEmail(f.email)) Utils::printError("Invalid email.");
        else break;
    }
    while (true) {
        f.phone = Utils::getString("  Phone Number    : ");
        if (!Utils::isValidPhone(f.phone)) Utils::printError("Invalid phone.");
        else break;
    }
    Utils::printInfo("Enter available days separated by commas (e.g. Mon,Tue,Wed,Thu,Fri)");
    std::string days = Utils::getString("  Available Days  : ");
    f.availableDays = Utils::split(days, ',');
    for (auto& d : f.availableDays) d = Utils::trim(d);

    if (Utils::getConfirmation("  Save this faculty member?")) {
        list.push_back(f);
        if (saveAll(list)) Utils::printSuccess("Faculty \"" + f.name + "\" added. ID: " + f.facultyId);
        else Utils::printError("Failed to save.");
    } else Utils::printWarning("Cancelled.");
    Utils::pauseForEnter();
}

void FacultyManager::editFaculty() {
    Utils::clearScreen();
    Utils::printHeader("  EDIT FACULTY", 62);
    std::cout << "\n";
    std::string fid = Utils::getString("  Enter Faculty ID: ");
    auto list = loadAll();
    int idx = -1;
    for (int i = 0; i < (int)list.size(); i++) if (list[i].facultyId == fid) { idx = i; break; }
    if (idx == -1) { Utils::printError("Faculty ID not found."); Utils::pauseForEnter(); return; }

    Faculty& f = list[idx];
    Utils::setColor(CLR_YELLOW);
    std::cout << "\n  Editing: " << f.name << "\n";
    Utils::setColor(CLR_DARK_GRAY);
    std::cout << "  (Press ENTER to keep current)\n\n";
    Utils::resetColor();

    auto edit = [](const std::string& prompt, const std::string& current) {
        Utils::setColor(CLR_GRAY);
        std::cout << "  " << prompt << " [" << current << "]: ";
        Utils::setColor(CLR_WHITE);
        std::string v; std::getline(std::cin, v); v = Utils::trim(v);
        return v.empty() ? current : v;
    };
    f.name        = edit("Full Name    ", f.name);
    f.department  = edit("Department   ", f.department);
    f.designation = edit("Designation  ", f.designation);
    f.email       = edit("Email        ", f.email);
    f.phone       = edit("Phone        ", f.phone);

    std::string daysStr = Utils::join(f.availableDays, ",");
    daysStr = edit("Available Days", daysStr);
    f.availableDays = Utils::split(daysStr, ',');
    for (auto& d : f.availableDays) d = Utils::trim(d);

    if (Utils::getConfirmation("  Save changes?")) {
        if (saveAll(list)) Utils::printSuccess("Faculty updated.");
        else Utils::printError("Failed to save.");
    } else Utils::printWarning("Edit cancelled.");
    Utils::pauseForEnter();
}

void FacultyManager::deleteFaculty() {
    Utils::clearScreen();
    Utils::printHeader("  DELETE FACULTY", 62);
    std::cout << "\n";
    std::string fid = Utils::getString("  Enter Faculty ID: ");
    auto list = loadAll();
    int idx = -1;
    for (int i = 0; i < (int)list.size(); i++) if (list[i].facultyId == fid) { idx = i; break; }
    if (idx == -1) { Utils::printError("Faculty ID not found."); Utils::pauseForEnter(); return; }
    Utils::setColor(CLR_YELLOW);
    std::cout << "\n  Faculty: " << list[idx].name << " | Dept: " << list[idx].department << "\n";
    Utils::resetColor();
    if (Utils::getConfirmation("  Delete this faculty member?")) {
        list.erase(list.begin() + idx);
        if (saveAll(list)) Utils::printSuccess("Faculty deleted.");
        else Utils::printError("Failed to save.");
    } else Utils::printWarning("Cancelled.");
    Utils::pauseForEnter();
}

void FacultyManager::searchFaculty() {
    Utils::clearScreen();
    Utils::printHeader("  SEARCH FACULTY", 62);
    std::cout << "\n    [1] By ID  [2] By Name  [3] By Department\n\n";
    int ch = Utils::getMenuChoice("  Search by: ", 1, 3);
    std::string query = Utils::getString("  Search term: ");
    auto all = loadAll();
    std::vector<Faculty> results;
    for (auto& f : all) {
        bool match = false;
        switch (ch) {
            case 1: match = Utils::containsIgnoreCase(f.facultyId, query); break;
            case 2: match = Utils::containsIgnoreCase(f.name, query); break;
            case 3: match = Utils::containsIgnoreCase(f.department, query); break;
        }
        if (match) results.push_back(f);
    }
    std::cout << "\n";
    printFacultyTable(results);
    Utils::pauseForEnter();
}

void FacultyManager::viewAllFaculty() {
    Utils::clearScreen();
    Utils::printHeader("  ALL FACULTY", 62);
    std::cout << "\n";
    auto list = loadAll();
    std::sort(list.begin(), list.end(), [](auto& a, auto& b){ return a.name < b.name; });
    printFacultyTable(list);
    Utils::pauseForEnter();
}

void FacultyManager::viewFaculty(const std::string& id) {
    auto f = findById(id);
    if (f.isEmpty()) { Utils::printError("Faculty not found."); return; }
    Utils::clearScreen();
    Utils::printHeader("  FACULTY PROFILE", 62);
    std::cout << "\n";
    auto row = [](const std::string& label, const std::string& val) {
        Utils::setColor(CLR_DARK_CYAN);
        std::cout << "  " << std::left << std::setw(20) << label;
        Utils::setColor(CLR_WHITE);
        std::cout << ": " << val << "\n";
        Utils::resetColor();
    };
    row("Faculty ID",   f.facultyId);
    row("Name",         f.name);
    row("Department",   f.department);
    row("Designation",  f.designation);
    row("Email",        f.email);
    row("Phone",        f.phone);
    row("Avail. Days",  Utils::join(f.availableDays, ", "));
    row("Assigned Exams", std::to_string(f.getWorkload()));
    Utils::pauseForEnter();
}