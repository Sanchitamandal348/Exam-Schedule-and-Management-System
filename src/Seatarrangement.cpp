#include "SeatArrangement.h"
#include "FileManager.h"
#include "Scheduler.h"
#include "Student.h"
#include "Hall.h"
#include <iostream>
#include <algorithm>
#include <iomanip>
#include <fstream>

std::string SeatRecord::serialize() const {
    return examId + "|" + seatNumber + "|" + studentId + "|" + studentName + "|" + rollNumber;
}

SeatRecord SeatRecord::deserialize(const std::string& line) {
    auto parts = Utils::split(line, '|');
    SeatRecord r;
    if (parts.size() >= 5) {
        r.examId       = parts[0]; r.seatNumber   = parts[1];
        r.studentId    = parts[2]; r.studentName  = parts[3];
        r.rollNumber   = parts[4];
    }
    return r;
}

SeatArrangement::SeatArrangement() {}

std::vector<SeatRecord> SeatArrangement::loadAll() const {
    std::vector<SeatRecord> list;
    for (auto& line : FileManager::loadLines(FILE_SEATS))
        list.push_back(SeatRecord::deserialize(line));
    return list;
}

bool SeatArrangement::saveAll(const std::vector<SeatRecord>& list) const {
    std::vector<std::string> lines;
    for (auto& r : list) lines.push_back(r.serialize());
    return FileManager::saveLines(FILE_SEATS, lines);
}

std::vector<SeatRecord> SeatArrangement::getSeatsForExam(const std::string& examId) const {
    std::vector<SeatRecord> result;
    for (auto& r : loadAll()) if (r.examId == examId) result.push_back(r);
    return result;
}

std::string SeatArrangement::getSeatForStudent(const std::string& examId, const std::string& studentId) const {
    for (auto& r : loadAll())
        if (r.examId == examId && r.studentId == studentId) return r.seatNumber;
    return "Not Assigned";
}

bool SeatArrangement::generateSeats(const std::string& examId) {
    Scheduler scheduler;
    Exam exam = scheduler.findById(examId);
    if (exam.isEmpty()) { Utils::printError("Exam not found: " + examId); return false; }

    HallManager hallMgr;
    Hall hall = hallMgr.findByNumber(exam.hallNumber);
    if (hall.isEmpty()) { Utils::printError("Hall not found: " + exam.hallNumber); return false; }

    StudentManager studentMgr;
    auto students = studentMgr.findByDeptSem(exam.department, exam.semester);

    if (students.empty()) {
        Utils::printWarning("No students found for " + exam.department + " Sem " + exam.semester);
        return false;
    }

    std::sort(students.begin(), students.end(), [](const Student& a, const Student& b){
        return a.rollNumber < b.rollNumber;
    });

    auto all = loadAll();

all.erase(
    std::remove_if(
        all.begin(),
        all.end(),
        [&examId](const SeatRecord& r) {
            return r.examId == examId;
        }),
    all.end());
    int seatNum = 1;
    int capacity = hall.capacity;
    int assigned = 0;

    for (auto& s : students) {
        if (seatNum > capacity) break;
        SeatRecord r;
        r.examId       = examId;
        r.seatNumber   = std::to_string(seatNum++);
        r.studentId    = s.studentId;
        r.studentName  = s.name;
        r.rollNumber   = s.rollNumber;
        all.push_back(r);
        assigned++;
    }

    if (saveAll(all)) {
        Utils::printSuccess("Seat arrangement generated: " + std::to_string(assigned) +
            " student(s) assigned in Hall " + hall.hallNumber + " (Cap: " + std::to_string(capacity) + ")");
        if ((int)students.size() > capacity)
            Utils::printWarning(std::to_string((int)students.size() - capacity) +
                " student(s) could not be seated — hall capacity exceeded!");
        return true;
    }
    Utils::printError("Failed to save seat arrangement.");
    return false;
}

void SeatArrangement::printSeatingTable(const std::vector<SeatRecord>& seats) const {
    if (seats.empty()) { Utils::printWarning("No seating plan available."); return; }
    std::vector<Utils::Column> cols = {
        {"Seat No", 8, true}, {"Roll Number", 14}, {"Student Name", 28}, {"Student ID", 10}
    };
    Utils::printTableHeader(cols);
    for (auto& r : seats)
        Utils::printTableRow({r.seatNumber, r.rollNumber, r.studentName, r.studentId}, cols);
    Utils::printTableFooter(cols);
    Utils::setColor(CLR_DARK_GRAY);
    std::cout << "  Total Seats Assigned: " << seats.size() << "\n";
    Utils::resetColor();
}

void SeatArrangement::viewSeatingPlan(const std::string& examId) {
    Utils::clearScreen();
    Scheduler sch;
    Exam exam = sch.findById(examId);
    if (exam.isEmpty()) { Utils::printError("Exam not found."); Utils::pauseForEnter(); return; }

    Utils::printHeader("  SEATING PLAN", 62);
    Utils::setColor(CLR_YELLOW);
    std::cout << "\n  Exam    : " << exam.subjectName << " (" << exam.subjectCode << ")\n"
              << "  Date    : " << exam.date << " at " << exam.time << "\n"
              << "  Hall    : " << exam.hallNumber << "\n"
              << "  Dept    : " << exam.department << " | Sem: " << exam.semester << "\n\n";
    Utils::resetColor();

    auto seats = getSeatsForExam(examId);
    if (seats.empty()) {
        Utils::printWarning("No seats generated yet. Generate them first.");
        Utils::pauseForEnter(); return;
    }
    printSeatingTable(seats);

    if (Utils::getConfirmation("  Save seating plan to reports folder?")) {
        std::string filename = REPORT_DIR + std::string("seats_") + examId + ".txt";
        FileManager::ensureDir(REPORT_DIR);
        std::ofstream f(filename);
        if (f.is_open()) {
            f << "SEATING PLAN\n";
            f << "============================================================\n";
            f << "Exam     : " << exam.subjectName << " (" << exam.subjectCode << ")\n";
            f << "Date     : " << exam.date << " at " << exam.time << "\n";
            f << "Hall     : " << exam.hallNumber << "\n";
            f << "Dept/Sem : " << exam.department << " / " << exam.semester << "\n";
            f << "============================================================\n";
            f << std::left << std::setw(10) << "Seat No"
              << std::setw(16) << "Roll Number"
              << std::setw(30) << "Student Name"
              << "Student ID\n";
            f << std::string(70, '-') << "\n";
            for (auto& r : seats)
                f << std::setw(10) << r.seatNumber
                  << std::setw(16) << r.rollNumber
                  << std::setw(30) << r.studentName
                  << r.studentId << "\n";
            Utils::printSuccess("Saved to " + filename);
        } else {
            Utils::printError("Could not create report file.");
        }
    }
    Utils::pauseForEnter();
}

void SeatArrangement::menu(const std::vector<std::string>& breadcrumb) {
    while (true) {
        Utils::clearScreen();
        auto bc = breadcrumb; bc.push_back("Seat Arrangement");
        Utils::printBreadcrumb(bc);
        Utils::printHeader("  SEAT ARRANGEMENT MODULE", 62);
        Utils::setColor(CLR_WHITE);
        std::cout << "\n    [1]  Generate Seating Plan for Exam\n"
                     "    [2]  View Seating Plan\n"
                     "    [0]  Back\n\n";
        int ch = Utils::getMenuChoice("  Enter choice: ", 0, 2);
        switch (ch) {
            case 1: {
                Utils::clearScreen();
                Utils::printHeader("  GENERATE SEATING PLAN", 62);
                std::string eid = Utils::getString("  Enter Exam ID: ");
                Utils::showSpinner("  Generating seats...", 1200);
                generateSeats(eid);
                Utils::pauseForEnter();
                break;
            }
            case 2: {
                Utils::clearScreen();
                std::string eid = Utils::getString("  Enter Exam ID: ");
                viewSeatingPlan(eid);
                break;
            }
            case 0: return;
        }
    }
}