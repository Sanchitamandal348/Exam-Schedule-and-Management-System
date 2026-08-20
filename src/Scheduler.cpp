#include "Scheduler.h"
#include "FileManager.h"
#include "NotificationCenter.h"
#include <iostream>
#include <algorithm>
#include <iomanip>

Scheduler::Scheduler() {}

std::vector<Exam> Scheduler::loadAll() const {
    std::vector<Exam> list;
    for (auto& line : FileManager::loadLines(FILE_EXAMS))
        list.push_back(Exam::deserialize(line));
    return list;
}

bool Scheduler::saveAll(const std::vector<Exam>& list) const {
    std::vector<std::string> lines;
    for (auto& e : list) lines.push_back(e.serialize());
    return FileManager::saveLines(FILE_EXAMS, lines);
}

Exam Scheduler::findById(const std::string& id) const {
    for (auto& e : loadAll()) if (e.examId == id) return e;
    return Exam{};
}

std::string Scheduler::nextExamId() const {
    auto all = loadAll();
    int maxNum = 0;
    for (auto& e : all) {
        try { int n = std::stoi(e.examId.substr(4)); if (n > maxNum) maxNum = n; } catch(...) {}
    }
    return Utils::generateId("EXAM", maxNum + 1);
}

int Scheduler::getTotalCount()     const { return (int)loadAll().size(); }
int Scheduler::getScheduledCount() const {
    int c=0; for (auto& e : loadAll()) if (e.status==ExamStatus::SCHEDULED) c++; return c;
}
int Scheduler::getCompletedCount() const {
    int c=0; for (auto& e : loadAll()) if (e.status==ExamStatus::COMPLETED) c++; return c;
}
int Scheduler::getPendingCount() const {
    int c=0; for (auto& e : loadAll()) if (e.isUpcoming()) c++; return c;
}

std::vector<Exam> Scheduler::getUpcomingExams() const {
    std::vector<Exam> result;
    for (auto& e : loadAll()) if (e.isUpcoming()) result.push_back(e);
    std::sort(result.begin(), result.end(), [](const Exam& a, const Exam& b){
        return Utils::compareDates(a.date, b.date) < 0;
    });
    return result;
}
std::vector<Exam> Scheduler::getCompletedExams() const {
    std::vector<Exam> result;
    for (auto& e : loadAll()) if (e.isCompleted()) result.push_back(e);
    return result;
}
std::vector<Exam> Scheduler::getExamsForStudent(const std::string& dept, const std::string& sem) const {
    std::vector<Exam> result;
    for (auto& e : loadAll())
        if (Utils::toLower(e.department)==Utils::toLower(dept) && e.semester==sem)
            result.push_back(e);
    std::sort(result.begin(), result.end(), [](const Exam& a, const Exam& b){
        return Utils::compareDates(a.date, b.date) < 0;
    });
    return result;
}

ConflictResult Scheduler::checkConflicts(const Exam& proposed, const std::string& excludeId) const {
    ConflictResult cr;
    auto all = loadAll();

    for (auto& e : all) {
        if (e.examId == excludeId) continue;
        if (e.status == ExamStatus::CANCELLED) continue;
        bool sameSlot = (e.date == proposed.date && e.time == proposed.time);

        if (sameSlot && e.hallNumber == proposed.hallNumber) {
            cr.hasConflict = true;
            cr.messages.push_back("HALL CONFLICT: Hall " + proposed.hallNumber +
                " is already booked for exam " + e.examId + " (" + e.subjectName + ")");
            auto altHalls = hallMgr_.getAvailableHalls(0, proposed.date, proposed.time);
            if (!altHalls.empty()) {
                std::string sugg = "Suggested halls: ";
                int cnt = 0;
                for (auto& h : altHalls) {
                    if (cnt++ >= 3) break;
                    sugg += h.hallNumber + "(cap:" + std::to_string(h.capacity) + ") ";
                }
                cr.suggestions.push_back(sugg);
            }
        }

        if (sameSlot && !proposed.invigilatorId.empty() &&
            e.invigilatorId == proposed.invigilatorId) {
            cr.hasConflict = true;
            cr.messages.push_back("FACULTY CONFLICT: Invigilator " + proposed.invigilatorName +
                " is already assigned to exam " + e.examId);
            cr.suggestions.push_back("Auto-assign will choose another available invigilator.");
        }

        if (sameSlot && e.department == proposed.department &&
            e.semester == proposed.semester) {
            cr.hasConflict = true;
            cr.messages.push_back("SEMESTER CONFLICT: " + proposed.department + " Sem " +
                proposed.semester + " already has exam at this date/time (" + e.subjectName + ")");
        }

        if (e.subjectCode == proposed.subjectCode &&
            e.department  == proposed.department &&
            e.semester    == proposed.semester) {
            cr.hasConflict = true;
            cr.messages.push_back("DUPLICATE: Exam for " + proposed.subjectCode +
                " already scheduled on " + e.date + " at " + e.time);
        }
    }

    Hall h = hallMgr_.findByNumber(proposed.hallNumber);
    if (!h.isEmpty() && !h.isAvailable) {
        cr.hasConflict = true;
        cr.messages.push_back("HALL UNAVAILABLE: Hall " + proposed.hallNumber + " is marked as unavailable.");
    }

    return cr;
}

void Scheduler::printConflicts(const ConflictResult& cr) const {
    if (!cr.hasConflict) {
        Utils::printSuccess("No conflicts detected.");
        return;
    }
    Utils::printWarning("Conflicts detected:");
    for (auto& m : cr.messages) {
        Utils::setColor(CLR_RED);
        std::cout << "    * " << m << "\n";
        Utils::resetColor();
    }
    if (!cr.suggestions.empty()) {
        Utils::setColor(CLR_GREEN);
        std::cout << "\n  Suggestions:\n";
        for (auto& s : cr.suggestions) std::cout << "    > " << s << "\n";
        Utils::resetColor();
    }
}

void Scheduler::autoAssignInvigilator(Exam& exam) const {
    auto faculty = facultyMgr_.getAvailableFaculty(exam.examId);
    for (auto& f : faculty) {
        bool busy = false;
        for (auto& e : loadAll()) {
            if (e.examId == exam.examId) continue;
            if (e.invigilatorId == f.facultyId && e.date == exam.date && e.time == exam.time) {
                busy = true; break;
            }
        }
        if (!busy) {
            exam.invigilatorId   = f.facultyId;
            exam.invigilatorName = f.name;
            return;
        }
    }
}

void Scheduler::printExamTable(const std::vector<Exam>& list) const {
    if (list.empty()) { Utils::printWarning("No exams found."); return; }
    std::vector<Utils::Column> cols = {
        {"Exam ID",8}, {"Subject",18}, {"Dept",10}, {"Sem",5},
        {"Date",12}, {"Time",7}, {"Hall",8}, {"Invigilator",16}, {"Status",10}
    };
    Utils::printTableHeader(cols);
    for (auto& e : list) {
        if (e.status == ExamStatus::COMPLETED) Utils::setColor(CLR_DARK_GRAY);
        else if (e.status == ExamStatus::CANCELLED) Utils::setColor(CLR_RED);
        else if (e.isUpcoming()) Utils::setColor(CLR_GREEN);
        Utils::printTableRow({e.examId, e.subjectName, e.department, e.semester,
            e.date, e.time, e.hallNumber, e.invigilatorName, e.statusStr()}, cols);
        Utils::resetColor();
    }
    Utils::printTableFooter(cols);
    Utils::setColor(CLR_DARK_GRAY);
    std::cout << "  Total: " << list.size() << " exam(s) | ";
    Utils::setColor(CLR_GREEN);
    std::cout << "Green=Upcoming ";
    Utils::setColor(CLR_DARK_GRAY);
    std::cout << "Gray=Completed ";
    Utils::setColor(CLR_RED);
    std::cout << "Red=Cancelled\n";
    Utils::resetColor();
}

void Scheduler::createExam() {
    Utils::clearScreen();
    Utils::printHeader("  CREATE EXAM SCHEDULE", 62);
    Utils::printInfo("Follow the wizard to schedule a new exam.");
    std::cout << "\n";

    Exam exam;
    exam.examId = nextExamId();
    Utils::setColor(CLR_YELLOW);
    std::cout << "  Exam ID: " << exam.examId << "\n\n";
    Utils::resetColor();

    Utils::setColor(CLR_CYAN); std::cout << "  [Step 1/6] Subject\n"; Utils::resetColor();
    exam.subjectCode = Utils::toUpper(Utils::getString("  Subject Code     : "));
    Subject sub = subjectMgr_.findByCode(exam.subjectCode);
    if (!sub.isEmpty()) {
        exam.subjectName  = sub.subjectName;
        exam.department   = sub.department;
        exam.semester     = sub.semester;
        exam.durationMins = sub.examDurationMins;
        Utils::printInfo("Auto-filled: " + exam.subjectName + " | " + exam.department + " | Sem " + exam.semester);
    } else {
        exam.subjectName  = Utils::getString("  Subject Name     : ");
        exam.department   = Utils::getString("  Department       : ");
        exam.semester     = Utils::getString("  Semester         : ");
        exam.durationMins = Utils::getInt("  Duration (mins)  : ", 30, 300);
    }

    Utils::setColor(CLR_CYAN); std::cout << "\n  [Step 2/6] Date & Time\n"; Utils::resetColor();
    while (true) {
        exam.date = Utils::getString("  Exam Date (DD-MM-YYYY): ");
        if (!Utils::isValidDate(exam.date)) Utils::printError("Invalid date format. Use DD-MM-YYYY");
        else break;
    }
    while (true) {
        exam.time = Utils::getString("  Start Time (HH:MM): ");
        if (!Utils::isValidTime(exam.time)) Utils::printError("Invalid time format. Use HH:MM");
        else break;
    }

    Utils::setColor(CLR_CYAN); std::cout << "\n  [Step 3/6] Hall Selection\n"; Utils::resetColor();
    int studentCount = (int)studentMgr_.findByDeptSem(exam.department, exam.semester).size();
    Utils::printInfo("Students in " + exam.department + " Sem " + exam.semester + ": " + std::to_string(studentCount));
    auto avHalls = hallMgr_.getAvailableHalls(studentCount, exam.date, exam.time);
    if (!avHalls.empty()) {
        Utils::setColor(CLR_GREEN);
        std::cout << "  Available halls (auto-suggested):\n";
        int idx = 0;
        for (auto& h : avHalls) {
            std::cout << "    [" << ++idx << "] Hall " << h.hallNumber << " (Cap: " << h.capacity << ", Floor: " << h.floor << ")\n";
        }
        Utils::resetColor();
    }
    exam.hallNumber = Utils::getString("  Enter Hall Number: ");

    Utils::setColor(CLR_CYAN); std::cout << "\n  [Step 4/6] Invigilator\n"; Utils::resetColor();
    Utils::printInfo("Enter Faculty ID or press ENTER for auto-assign");
    std::string facId = Utils::getString("  Faculty ID (ENTER=auto): ", true);
    if (facId.empty()) {
        autoAssignInvigilator(exam);
        Utils::printSuccess("Auto-assigned: " + exam.invigilatorName + " (" + exam.invigilatorId + ")");
    } else {
        Faculty fac = facultyMgr_.findById(facId);
        if (fac.isEmpty()) {
            Utils::printWarning("Faculty ID not found. Will auto-assign.");
            autoAssignInvigilator(exam);
        } else {
            exam.invigilatorId   = fac.facultyId;
            exam.invigilatorName = fac.name;
        }
    }

    Utils::setColor(CLR_CYAN); std::cout << "\n  [Step 5/6] Conflict Detection\n"; Utils::resetColor();
    Utils::showSpinner("  Checking for conflicts...", 1000);
    auto cr = checkConflicts(exam);
    printConflicts(cr);

    if (cr.hasConflict) {
        if (!Utils::getConfirmation("  Conflicts found. Force save anyway?")) {
            Utils::printWarning("Scheduling cancelled.");
            Utils::pauseForEnter(); return;
        }
    }

    Utils::setColor(CLR_CYAN); std::cout << "\n  [Step 6/6] Confirmation\n\n"; Utils::resetColor();
    Utils::setColor(CLR_WHITE);
    std::cout << "  Subject    : " << exam.subjectName << " (" << exam.subjectCode << ")\n"
              << "  Department : " << exam.department << " | Semester: " << exam.semester << "\n"
              << "  Date/Time  : " << exam.date << " at " << exam.time << "\n"
              << "  Hall       : " << exam.hallNumber << "\n"
              << "  Invigilator: " << exam.invigilatorName << "\n"
              << "  Duration   : " << exam.durationMins << " minutes\n\n";
    Utils::resetColor();

    if (Utils::getConfirmation("  Confirm and save this exam?")) {
        auto list = loadAll();
        list.push_back(exam);
        if (saveAll(list)) {
            hallMgr_.bookSlot(exam.hallNumber, exam.date, exam.time);
            facultyMgr_.assignExam(exam.invigilatorId, exam.examId);
            NotificationCenter nc;
            nc.addNotification("NEW EXAM", "Exam scheduled: " + exam.subjectName +
                " on " + exam.date + " at " + exam.time + " in Hall " + exam.hallNumber);
            Utils::printSuccess("Exam scheduled successfully! ID: " + exam.examId);
        } else {
            Utils::printError("Failed to save exam.");
        }
    } else {
        Utils::printWarning("Scheduling cancelled.");
    }
    Utils::pauseForEnter();
}

void Scheduler::editExam() {
    Utils::clearScreen();
    Utils::printHeader("  EDIT EXAM", 62);
    std::cout << "\n";
    std::string eid = Utils::getString("  Enter Exam ID to edit: ");
    auto list = loadAll();
    int idx = -1;
    for (int i = 0; i < (int)list.size(); i++) if (list[i].examId == eid) { idx = i; break; }
    if (idx == -1) { Utils::printError("Exam ID not found."); Utils::pauseForEnter(); return; }

    Exam& e = list[idx];
    Utils::setColor(CLR_YELLOW);
    std::cout << "\n  Editing: " << e.subjectName << " | " << e.date << " " << e.time << "\n";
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

    hallMgr_.releaseSlot(e.hallNumber, e.date, e.time);
    facultyMgr_.removeExam(e.invigilatorId, e.examId);

    std::string newDate = edit("Date (DD-MM-YYYY)", e.date);
    if (!Utils::isValidDate(newDate)) { Utils::printError("Invalid date."); newDate = e.date; }
    std::string newTime = edit("Time (HH:MM)      ", e.time);
    if (!Utils::isValidTime(newTime)) { Utils::printError("Invalid time."); newTime = e.time; }
    std::string newHall = edit("Hall Number       ", e.hallNumber);

    e.date       = newDate;
    e.time       = newTime;
    e.hallNumber = newHall;

    auto cr = checkConflicts(e, e.examId);
    printConflicts(cr);

    if (Utils::getConfirmation("  Save changes?")) {
        if (saveAll(list)) {
            hallMgr_.bookSlot(e.hallNumber, e.date, e.time);
            facultyMgr_.assignExam(e.invigilatorId, e.examId);
            NotificationCenter nc;
            nc.addNotification("SCHEDULE CHANGE", "Exam " + e.examId + " (" + e.subjectName +
                ") rescheduled to " + e.date + " at " + e.time);
            Utils::printSuccess("Exam updated.");
        } else Utils::printError("Failed to save.");
    } else {
        hallMgr_.bookSlot(e.hallNumber, e.date, e.time);
        facultyMgr_.assignExam(e.invigilatorId, e.examId);
        Utils::printWarning("Edit cancelled.");
    }
    Utils::pauseForEnter();
}

void Scheduler::cancelExam() {
    Utils::clearScreen();
    Utils::printHeader("  CANCEL EXAM", 62);
    std::cout << "\n";
    std::string eid = Utils::getString("  Enter Exam ID to cancel: ");
    auto list = loadAll();
    int idx = -1;
    for (int i = 0; i < (int)list.size(); i++) if (list[i].examId == eid) { idx = i; break; }
    if (idx == -1) { Utils::printError("Exam ID not found."); Utils::pauseForEnter(); return; }

    Utils::setColor(CLR_YELLOW);
    std::cout << "\n  Exam: " << list[idx].subjectName << " | " << list[idx].date << " " << list[idx].time << "\n";
    Utils::resetColor();

    if (Utils::getConfirmation("  Cancel this exam?")) {
        hallMgr_.releaseSlot(list[idx].hallNumber, list[idx].date, list[idx].time);
        facultyMgr_.removeExam(list[idx].invigilatorId, list[idx].examId);
        list[idx].status = ExamStatus::CANCELLED;
        if (saveAll(list)) {
            NotificationCenter nc;
            nc.addNotification("EXAM CANCELLED", "Exam " + list[idx].examId + " (" +
                list[idx].subjectName + ") has been cancelled.");
            Utils::printSuccess("Exam cancelled.");
        } else Utils::printError("Failed.");
    } else Utils::printWarning("Cancelled.");
    Utils::pauseForEnter();
}

void Scheduler::markCompleted() {
    Utils::clearScreen();
    Utils::printHeader("  MARK EXAM AS COMPLETED", 62);
    std::cout << "\n";
    std::string eid = Utils::getString("  Enter Exam ID: ");
    auto list = loadAll();
    int idx = -1;
    for (int i = 0; i < (int)list.size(); i++) if (list[i].examId == eid) { idx = i; break; }
    if (idx == -1) { Utils::printError("Exam ID not found."); Utils::pauseForEnter(); return; }
    list[idx].status = ExamStatus::COMPLETED;
    if (saveAll(list)) Utils::printSuccess("Exam marked as completed.");
    else Utils::printError("Failed.");
    Utils::pauseForEnter();
}

void Scheduler::viewAllExams() {
    Utils::clearScreen();
    Utils::printHeader("  ALL EXAM SCHEDULES", 62);
    std::cout << "\n    Sort: [1] Date  [2] Semester  [3] Subject  [4] Hall  [5] Faculty\n\n";
    int sortBy = Utils::getMenuChoice("  Sort by: ", 1, 5);
    auto list = loadAll();
    switch (sortBy) {
        case 1: std::sort(list.begin(), list.end(), [](const Exam& a, const Exam& b){
                    return Utils::compareDates(a.date, b.date) < 0; }); break;
        case 2: std::sort(list.begin(), list.end(), [](const Exam& a, const Exam& b){
                    return a.semester < b.semester; }); break;
        case 3: std::sort(list.begin(), list.end(), [](const Exam& a, const Exam& b){
                    return a.subjectName < b.subjectName; }); break;
        case 4: std::sort(list.begin(), list.end(), [](const Exam& a, const Exam& b){
                    return a.hallNumber < b.hallNumber; }); break;
        case 5: std::sort(list.begin(), list.end(), [](const Exam& a, const Exam& b){
                    return a.invigilatorName < b.invigilatorName; }); break;
    }
    std::cout << "\n";
    printExamTable(list);
    Utils::pauseForEnter();
}

void Scheduler::viewExamsByDate() {
    Utils::clearScreen();
    Utils::printHeader("  EXAMS BY DATE", 62);
    std::cout << "\n";
    std::string date = Utils::getString("  Enter Date (DD-MM-YYYY): ");
    auto all = loadAll();
    std::vector<Exam> result;
    for (auto& e : all) if (e.date == date) result.push_back(e);
    if (result.empty()) Utils::printWarning("No exams on " + date);
    else printExamTable(result);
    Utils::pauseForEnter();
}

void Scheduler::viewExamsBySemester() {
    Utils::clearScreen();
    Utils::printHeader("  EXAMS BY SEMESTER", 62);
    std::cout << "\n";
    std::string dept = Utils::getString("  Department: ");
    std::string sem  = Utils::getString("  Semester  : ");
    auto result = getExamsForStudent(dept, sem);
    if (result.empty()) Utils::printWarning("No exams found.");
    else printExamTable(result);
    Utils::pauseForEnter();
}

void Scheduler::viewExamDetails(const std::string& examId) {
    auto e = findById(examId);
    if (e.isEmpty()) { Utils::printError("Exam not found."); return; }
    Utils::clearScreen();
    Utils::printHeader("  EXAM DETAILS", 62);
    std::cout << "\n";
    auto row = [](const std::string& label, const std::string& val, int valColor = CLR_WHITE) {
        Utils::setColor(CLR_DARK_CYAN);
        std::cout << "  " << std::left << std::setw(22) << label;
        Utils::setColor(valColor);
        std::cout << ": " << val << "\n";
        Utils::resetColor();
    };
    row("Exam ID", e.examId, CLR_YELLOW);
    row("Subject Code", e.subjectCode);
    row("Subject Name", e.subjectName);
    row("Department", e.department);
    row("Semester", e.semester);
    row("Date", e.date, CLR_GREEN);
    row("Start Time", e.time, CLR_GREEN);
    row("Duration", std::to_string(e.durationMins) + " minutes");
    row("Hall Number", e.hallNumber, CLR_YELLOW);
    row("Invigilator", e.invigilatorName + " (" + e.invigilatorId + ")");
    row("Status", e.statusStr(), e.isUpcoming() ? CLR_GREEN :
        (e.isCompleted() ? CLR_GRAY : CLR_RED));
    if (e.isUpcoming()) {
        int days = Utils::daysUntil(e.date);
        row("Countdown", Utils::formatCountdown(days), CLR_YELLOW);
    }
    Utils::pauseForEnter();
}

void Scheduler::menu(const std::vector<std::string>& breadcrumb) {
    while (true) {
        Utils::clearScreen();
        auto bc = breadcrumb; bc.push_back("Exam Scheduling");
        Utils::printBreadcrumb(bc);
        Utils::printHeader("  EXAM SCHEDULING MODULE", 62);
        Utils::setColor(CLR_WHITE);
        std::cout << "\n    [1]  Create New Exam Schedule\n"
                     "    [2]  View All Exams\n"
                     "    [3]  View Exams by Date\n"
                     "    [4]  View Exams by Department/Semester\n"
                     "    [5]  Edit Exam\n"
                     "    [6]  Cancel Exam\n"
                     "    [7]  Mark Exam as Completed\n"
                     "    [8]  View Exam Details\n"
                     "    [0]  Back\n\n";
        int ch = Utils::getMenuChoice("  Enter choice: ", 0, 8);
        switch (ch) {
            case 1: createExam();          break;
            case 2: viewAllExams();        break;
            case 3: viewExamsByDate();     break;
            case 4: viewExamsBySemester(); break;
            case 5: editExam();            break;
            case 6: cancelExam();          break;
            case 7: markCompleted();       break;
            case 8: {
                std::string eid = Utils::getString("  Enter Exam ID: ");
                viewExamDetails(eid); break;
            }
            case 0: return;
        }
    }
}