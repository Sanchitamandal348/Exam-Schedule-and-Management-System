#include "ReportManager.h"
#include "FileManager.h"
#include <iostream>
#include <fstream>
#include <iomanip>
#include <algorithm>
#include <map>
#include <sstream>

ReportManager::ReportManager() {}

bool ReportManager::saveToFile(const std::string& filename, const std::string& content) {
    FileManager::ensureDir(REPORT_DIR);
    return FileManager::writeFile(filename, content);
}

void ReportManager::menu(const std::vector<std::string>& breadcrumb) {
    while (true) {
        Utils::clearScreen();
        auto bc = breadcrumb; bc.push_back("Reports");
        Utils::printBreadcrumb(bc);
        Utils::printHeader("  REPORTS MODULE", 62);
        Utils::setColor(CLR_WHITE);
        std::cout << "\n    [1]  Student Report\n"
                     "    [2]  Faculty Report\n"
                     "    [3]  Subject Report\n"
                     "    [4]  Hall Report\n"
                     "    [5]  Daily Schedule\n"
                     "    [6]  Semester-wise Schedule\n"
                     "    [7]  Completed Exams Report\n"
                     "    [8]  Upcoming Exams Report\n"
                     "    [9]  Hall Occupancy Report\n"
                     "    [0]  Back\n\n";
        int ch = Utils::getMenuChoice("  Enter choice: ", 0, 9);
        switch (ch) {
            case 1: reportStudents();       break;
            case 2: reportFaculty();        break;
            case 3: reportSubjects();       break;
            case 4: reportHalls();          break;
            case 5: reportDailySchedule();  break;
            case 6: reportSemesterSchedule(); break;
            case 7: reportCompletedExams(); break;
            case 8: reportUpcomingExams();  break;
            case 9: reportHallOccupancy();  break;
            case 0: return;
        }
    }
}

void ReportManager::reportStudents() {
    Utils::clearScreen();
    Utils::printHeader("  STUDENT REPORT", 62);
    auto students = studentMgr_.loadAll();
    std::sort(students.begin(), students.end(), [](const Student& a, const Student& b){
        return a.department < b.department || (a.department == b.department && a.semester < b.semester);
    });

    std::ostringstream oss;
    oss << "STUDENT REPORT - Generated: " << Utils::getCurrentDateTime() << "\n";
    oss << std::string(80, '=') << "\n";
    oss << std::left << std::setw(10) << "Stud.ID" << std::setw(14) << "Roll No"
        << std::setw(25) << "Name" << std::setw(15) << "Department"
        << std::setw(5) << "Sem" << std::setw(6) << "Sec" << "Email\n";
    oss << std::string(80, '-') << "\n";
    for (auto& s : students)
        oss << std::setw(10) << s.studentId << std::setw(14) << s.rollNumber
            << std::setw(25) << s.name << std::setw(15) << s.department
            << std::setw(5) << s.semester << std::setw(6) << s.section << s.email << "\n";
    oss << std::string(80, '=') << "\n";
    oss << "Total Students: " << students.size() << "\n";

    std::cout << "\n";
    std::map<std::string, int> deptCount;
    for (auto& s : students) deptCount[s.department]++;
    Utils::setColor(CLR_CYAN);
    std::cout << "  Summary by Department:\n";
    Utils::resetColor();
    for (auto& [dept, cnt] : deptCount) {
        Utils::setColor(CLR_WHITE);
        std::cout << "    " << std::left << std::setw(20) << dept << ": " << cnt << " students\n";
        Utils::resetColor();
    }
    Utils::setColor(CLR_YELLOW);
    std::cout << "\n  Total Students: " << students.size() << "\n\n";
    Utils::resetColor();

    if (Utils::getConfirmation("  Save report to file?")) {
        std::string fname = REPORT_DIR + std::string("student_report_") + Utils::getCurrentDate() + ".txt";
        std::replace(fname.begin(), fname.end(), '/', '-');
        if (saveToFile(fname, oss.str())) Utils::printSuccess("Saved: " + fname);
        else Utils::printError("Failed to save.");
    }
    Utils::pauseForEnter();
}

void ReportManager::reportFaculty() {
    Utils::clearScreen();
    Utils::printHeader("  FACULTY REPORT", 62);
    auto faculty = facultyMgr_.loadAll();
    std::sort(faculty.begin(), faculty.end(), [](const Faculty& a, const Faculty& b){
        return a.department < b.department;
    });

    std::vector<Utils::Column> cols = {
        {"ID",8}, {"Name",20}, {"Department",14}, {"Designation",16},
        {"Avail. Days",20}, {"Workload",8,true}
    };
    std::cout << "\n";
    Utils::printTableHeader(cols);
    for (auto& f : faculty) {
        Utils::printTableRow({f.facultyId, f.name, f.department, f.designation,
            Utils::join(f.availableDays, ","), std::to_string(f.getWorkload())}, cols);
    }
    Utils::printTableFooter(cols);
    Utils::setColor(CLR_YELLOW);
    std::cout << "  Total Faculty: " << faculty.size() << "\n";
    Utils::resetColor();
    Utils::pauseForEnter();
}

void ReportManager::reportSubjects() {
    Utils::clearScreen();
    Utils::printHeader("  SUBJECT REPORT", 62);
    auto subjects = subjectMgr_.loadAll();
    std::sort(subjects.begin(), subjects.end(), [](const Subject& a, const Subject& b){
        return a.department < b.department;
    });

    std::vector<Utils::Column> cols = {
        {"Code",10}, {"Subject Name",24}, {"Department",14},
        {"Sem",5}, {"Credits",7,true}, {"Duration",8,true}, {"Faculty ID",10}
    };
    std::cout << "\n";
    Utils::printTableHeader(cols);
    for (auto& s : subjects) {
        Utils::printTableRow({s.subjectCode, s.subjectName, s.department,
            s.semester, std::to_string(s.credits), std::to_string(s.examDurationMins),
            s.assignedFacultyId}, cols);
    }
    Utils::printTableFooter(cols);
    Utils::setColor(CLR_YELLOW);
    std::cout << "  Total Subjects: " << subjects.size() << "\n";
    Utils::resetColor();
    Utils::pauseForEnter();
}

void ReportManager::reportHalls() {
    Utils::clearScreen();
    Utils::printHeader("  HALL REPORT", 62);
    auto halls = hallMgr_.loadAll();
    std::vector<Utils::Column> cols = {
        {"Hall No",8}, {"Capacity",9,true}, {"Floor",6,true},
        {"Available",10}, {"Bookings",9,true}, {"Facilities",20}
    };
    std::cout << "\n";
    Utils::printTableHeader(cols);
    int totalCap = 0;
    for (auto& h : halls) {
        totalCap += h.capacity;
        Utils::printTableRow({h.hallNumber, std::to_string(h.capacity), std::to_string(h.floor),
            h.isAvailable ? "Yes" : "No",
            std::to_string((int)h.bookedSlots.size()), h.facilities}, cols);
    }
    Utils::printTableFooter(cols);
    Utils::setColor(CLR_YELLOW);
    std::cout << "  Total Halls: " << halls.size() << " | Total Capacity: " << totalCap << "\n";
    Utils::resetColor();
    Utils::pauseForEnter();
}

void ReportManager::reportDailySchedule() {
    Utils::clearScreen();
    Utils::printHeader("  DAILY SCHEDULE", 62);
    std::string date = Utils::getString("  Enter Date (DD-MM-YYYY): ");
    auto all = sched_.loadAll();
    std::vector<Exam> day;
    for (auto& e : all) if (e.date == date) day.push_back(e);
    std::sort(day.begin(), day.end(), [](const Exam& a, const Exam& b){ return a.time < b.time; });

    std::cout << "\n";
    Utils::setColor(CLR_CYAN);
    std::cout << "  Schedule for " << date << ":\n\n";
    Utils::resetColor();

    if (day.empty()) { Utils::printWarning("No exams scheduled on this date."); }
    else {
        std::vector<Utils::Column> cols = {
            {"Time",7}, {"Subject",22}, {"Dept",12}, {"Sem",5},
            {"Hall",8}, {"Invigilator",18}, {"Status",10}
        };
        Utils::printTableHeader(cols);
        for (auto& e : day)
            Utils::printTableRow({e.time, e.subjectName, e.department, e.semester,
                e.hallNumber, e.invigilatorName, e.statusStr()}, cols);
        Utils::printTableFooter(cols);
        Utils::setColor(CLR_YELLOW);
        std::cout << "  Total: " << day.size() << " exam(s)\n";
        Utils::resetColor();
    }
    Utils::pauseForEnter();
}

void ReportManager::reportSemesterSchedule() {
    Utils::clearScreen();
    Utils::printHeader("  SEMESTER-WISE SCHEDULE", 62);
    std::string dept = Utils::getString("  Department: ");
    std::string sem  = Utils::getString("  Semester  : ");
    auto result = sched_.getExamsForStudent(dept, sem);
    std::cout << "\n";
    if (result.empty()) { Utils::printWarning("No exams found."); }
    else {
        std::vector<Utils::Column> cols = {
            {"Exam ID",8}, {"Subject",22}, {"Date",12},
            {"Time",7}, {"Hall",8}, {"Duration",8,true}, {"Status",10}
        };
        Utils::printTableHeader(cols);
        for (auto& e : result)
            Utils::printTableRow({e.examId, e.subjectName, e.date,
                e.time, e.hallNumber, std::to_string(e.durationMins)+"min",
                e.statusStr()}, cols);
        Utils::printTableFooter(cols);
        Utils::setColor(CLR_YELLOW);
        std::cout << "  Total: " << result.size() << " exam(s)\n";
        Utils::resetColor();
    }
    Utils::pauseForEnter();
}

void ReportManager::reportCompletedExams() {
    Utils::clearScreen();
    Utils::printHeader("  COMPLETED EXAMS", 62);
    auto list = sched_.getCompletedExams();
    std::cout << "\n";
    if (list.empty()) Utils::printWarning("No completed exams.");
    else {
        std::vector<Utils::Column> cols = {
            {"Exam ID",8}, {"Subject",22}, {"Dept",12}, {"Sem",5},
            {"Date",12}, {"Time",7}, {"Hall",8}
        };
        Utils::printTableHeader(cols);
        for (auto& e : list)
            Utils::printTableRow({e.examId, e.subjectName, e.department,
                e.semester, e.date, e.time, e.hallNumber}, cols);
        Utils::printTableFooter(cols);
        Utils::setColor(CLR_GRAY);
        std::cout << "  Completed: " << list.size() << " exam(s)\n";
        Utils::resetColor();
    }
    Utils::pauseForEnter();
}

void ReportManager::reportUpcomingExams() {
    Utils::clearScreen();
    Utils::printHeader("  UPCOMING EXAMS", 62);
    auto list = sched_.getUpcomingExams();
    std::cout << "\n";
    if (list.empty()) Utils::printWarning("No upcoming exams.");
    else {
        std::vector<Utils::Column> cols = {
            {"Exam ID",8}, {"Subject",20}, {"Dept",12}, {"Sem",5},
            {"Date",12}, {"Time",7}, {"Hall",8}, {"Countdown",16}
        };
        Utils::printTableHeader(cols);
        for (auto& e : list) {
            Utils::setColor(CLR_GREEN);
            Utils::printTableRow({e.examId, e.subjectName, e.department,
                e.semester, e.date, e.time, e.hallNumber,
                Utils::formatCountdown(Utils::daysUntil(e.date))}, cols);
            Utils::resetColor();
        }
        Utils::printTableFooter(cols);
        Utils::setColor(CLR_GREEN);
        std::cout << "  Upcoming: " << list.size() << " exam(s)\n";
        Utils::resetColor();
    }
    Utils::pauseForEnter();
}

void ReportManager::reportHallOccupancy() {
    Utils::clearScreen();
    Utils::printHeader("  HALL OCCUPANCY REPORT", 62);
    auto halls = hallMgr_.loadAll();
    auto exams = sched_.loadAll();
    std::cout << "\n";

    std::vector<Utils::Column> cols = {
        {"Hall No",8}, {"Capacity",9,true}, {"Exams Held",10,true},
        {"Avg Students",12,true}, {"Utilization",12,true}
    };
    Utils::printTableHeader(cols);
    for (auto& h : halls) {
        int examCount = 0, totalStudents = 0;
        for (auto& e : exams) {
            if (e.hallNumber == h.hallNumber && e.status != ExamStatus::CANCELLED) {
                examCount++;
                auto students = studentMgr_.findByDeptSem(e.department, e.semester);
                totalStudents += (int)students.size();
            }
        }
        double avgStudents = examCount > 0 ? (double)totalStudents / examCount : 0;
        double utilization = h.capacity > 0 ? (avgStudents / h.capacity) * 100.0 : 0;
        std::ostringstream util;
        util << std::fixed << std::setprecision(1) << utilization << "%";
        std::ostringstream avg;
        avg << std::fixed << std::setprecision(1) << avgStudents;

        if (utilization > 90) Utils::setColor(CLR_RED);
        else if (utilization > 70) Utils::setColor(CLR_YELLOW);
        else Utils::setColor(CLR_GREEN);

        Utils::printTableRow({h.hallNumber, std::to_string(h.capacity),
            std::to_string(examCount), avg.str(), util.str()}, cols);
        Utils::resetColor();
    }
    Utils::printTableFooter(cols);
    Utils::setColor(CLR_DARK_GRAY);
    std::cout << "  [Green=<70%  Yellow=70-90%  Red=>90% utilization]\n";
    Utils::resetColor();
    Utils::pauseForEnter();
}