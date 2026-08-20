#include "Analytics.h"
#include <iostream>
#include <iomanip>
#include <map>
#include <algorithm>

Analytics::Analytics() {}

void Analytics::printAsciiBar(const std::string& label, double value, double maxValue,
                               int barWidth, int color) const {
    int filled = maxValue > 0 ? (int)((value / maxValue) * barWidth) : 0;
    if (filled > barWidth) filled = barWidth;
    Utils::setColor(CLR_WHITE);
    std::cout << "  " << std::left << std::setw(22) << label << ": [";
    Utils::setColor(color);
    std::cout << std::string(filled, '\xDB');
    Utils::setColor(CLR_DARK_GRAY);
    std::cout << std::string(barWidth - filled, '\xB2');
    Utils::setColor(CLR_WHITE);
    std::ostringstream valStr;
    valStr << std::fixed << std::setprecision(1) << value;
    std::cout << "] " << valStr.str() << "\n";
    Utils::resetColor();
}

int Analytics::computeQualityScore() const {
    int score = 100;
    auto exams = sched_.loadAll();

    for (size_t i = 0; i < exams.size(); i++) {
        if (exams[i].status == ExamStatus::CANCELLED) continue;
        for (size_t j = i+1; j < exams.size(); j++) {
            if (exams[j].status == ExamStatus::CANCELLED) continue;
            if (exams[i].date == exams[j].date && exams[i].time == exams[j].time) {
                if (exams[i].hallNumber == exams[j].hallNumber) score -= 10;
                if (exams[i].invigilatorId == exams[j].invigilatorId &&
                    !exams[i].invigilatorId.empty()) score -= 8;
                if (exams[i].department == exams[j].department &&
                    exams[i].semester == exams[j].semester) score -= 12;
            }
        }
    }
    for (auto& e : exams)
        if (e.status == ExamStatus::SCHEDULED && e.invigilatorId.empty()) score -= 3;

    return std::max(0, std::min(100, score));
}

void Analytics::showScheduleQualityScore() {
    int score = computeQualityScore();
    Utils::clearScreen();
    Utils::printHeader("  SCHEDULE QUALITY SCORE", 62);
    std::cout << "\n";

    int color = score >= 80 ? CLR_GREEN : (score >= 50 ? CLR_YELLOW : CLR_RED);
    printAsciiBar("Quality Score", (double)score, 100.0, 40, color);

    Utils::setColor(color);
    std::cout << "\n  Score: " << score << " / 100  ";
    if (score >= 80)       std::cout << "(Excellent - Well organized!)\n";
    else if (score >= 60)  std::cout << "(Good - Minor issues)\n";
    else if (score >= 40)  std::cout << "(Fair - Several conflicts exist)\n";
    else                   std::cout << "(Poor - Major scheduling issues!)\n";
    Utils::resetColor();

    auto exams = sched_.loadAll();
    int conflicts = 0;
    for (size_t i = 0; i < exams.size(); i++) {
        for (size_t j = i+1; j < exams.size(); j++) {
            if (exams[i].date == exams[j].date && exams[i].time == exams[j].time &&
                exams[i].status != ExamStatus::CANCELLED && exams[j].status != ExamStatus::CANCELLED)
                conflicts++;
        }
    }
    Utils::setColor(CLR_DARK_GRAY);
    std::cout << "\n  Total Exams Analyzed: " << exams.size()
              << "\n  Conflict Pairs Found : " << conflicts << "\n";
    Utils::resetColor();
    Utils::pauseForEnter();
}

void Analytics::showExamPressureMeter() {
    Utils::clearScreen();
    Utils::printHeader("  EXAM PRESSURE METER", 62);
    std::cout << "\n";
    Utils::printInfo("Analyzing exam density per department/semester...\n");

    auto exams = sched_.loadAll();
    std::map<std::string, std::vector<std::string>> groupedDates;
    for (auto& e : exams) {
        if (e.status == ExamStatus::CANCELLED) continue;
        std::string key = e.department + " Sem " + e.semester;
        groupedDates[key].push_back(e.date);
    }

    for (auto& [group, dates] : groupedDates) {
        std::sort(dates.begin(), dates.end(), [](const std::string& a, const std::string& b){
            return Utils::compareDates(a, b) < 0;
        });
        int maxDensity = 0;
        for (size_t i = 0; i < dates.size(); i++) {
            int cnt = 1;
            for (size_t j = i+1; j < dates.size(); j++) {
                int diff = std::abs(Utils::daysUntil(dates[j]) - Utils::daysUntil(dates[i]));
                if (diff <= 3) cnt++;
            }
            if (cnt > maxDensity) maxDensity = cnt;
        }
        int pressureColor = maxDensity >= 3 ? CLR_RED : (maxDensity >= 2 ? CLR_YELLOW : CLR_GREEN);
        printAsciiBar(group.substr(0, 22), (double)maxDensity, 5.0, 30, pressureColor);
        if (maxDensity >= 3) {
            Utils::setColor(CLR_RED);
            std::cout << "    ! HIGH PRESSURE: " << maxDensity << " exams in 3 days!\n";
            Utils::resetColor();
        }
    }
    if (groupedDates.empty()) Utils::printWarning("No exam data available.");
    Utils::pauseForEnter();
}

void Analytics::showHallUtilization() {
    Utils::clearScreen();
    Utils::printHeader("  HALL UTILIZATION ANALYSIS", 62);
    std::cout << "\n";
    auto halls = hallMgr_.loadAll();
    auto exams = sched_.loadAll();

    if (halls.empty()) { Utils::printWarning("No halls configured."); Utils::pauseForEnter(); return; }

    double totalUtil = 0;
    int hallCount = 0;
    for (auto& h : halls) {
        int totalStudents = 0, examCount = 0;
        for (auto& e : exams) {
            if (e.hallNumber == h.hallNumber && e.status != ExamStatus::CANCELLED) {
                auto students = studentMgr_.findByDeptSem(e.department, e.semester);
                totalStudents += (int)students.size();
                examCount++;
            }
        }
        double avgStudents = examCount > 0 ? (double)totalStudents / examCount : 0;
        double utilization = h.capacity > 0 ? (avgStudents / h.capacity) * 100.0 : 0;
        totalUtil += utilization;
        hallCount++;
        int barColor = utilization > 90 ? CLR_RED : (utilization > 60 ? CLR_YELLOW : CLR_GREEN);
        std::ostringstream lbl;
        lbl << "Hall " << std::setw(4) << h.hallNumber << " (cap:" << h.capacity << ")";
        printAsciiBar(lbl.str(), utilization, 100.0, 30, barColor);
    }
    double avgUtil = hallCount > 0 ? totalUtil / hallCount : 0;
    Utils::setColor(CLR_CYAN);
    std::cout << "\n  Average Utilization: ";
    Utils::setColor(avgUtil > 85 ? CLR_RED : (avgUtil > 60 ? CLR_YELLOW : CLR_GREEN));
    std::cout << std::fixed << std::setprecision(1) << avgUtil << "%\n\n";
    Utils::resetColor();

    if (avgUtil < 50) Utils::printInfo("Recommendation: Consider using smaller halls to save resources.");
    else if (avgUtil > 85) Utils::printWarning("Halls near capacity. Consider adding more halls or splitting batches.");
    Utils::pauseForEnter();
}

void Analytics::showFacultyWorkload() {
    Utils::clearScreen();
    Utils::printHeader("  FACULTY WORKLOAD ANALYSIS", 62);
    std::cout << "\n";
    auto faculty = facultyMgr_.loadAll();
    if (faculty.empty()) { Utils::printWarning("No faculty data."); Utils::pauseForEnter(); return; }

    int maxWorkload = 0;
    for (auto& f : faculty) if (f.getWorkload() > maxWorkload) maxWorkload = f.getWorkload();
    if (maxWorkload == 0) maxWorkload = 1;

    double totalWork = 0;
    for (auto& f : faculty) {
        int wl = f.getWorkload();
        totalWork += wl;
        int barColor = wl >= 6 ? CLR_RED : (wl >= 3 ? CLR_YELLOW : CLR_GREEN);
        std::string lbl = f.name.substr(0, 18);
        printAsciiBar(lbl, (double)wl, (double)maxWorkload, 30, barColor);
    }
    double avg = faculty.empty() ? 0 : totalWork / faculty.size();
    Utils::setColor(CLR_CYAN);
    std::cout << "\n  Average Workload: " << std::fixed << std::setprecision(1) << avg << " exams/faculty\n\n";
    Utils::resetColor();

    Utils::setColor(CLR_RED);
    bool anyOver = false;
    for (auto& f : faculty) if (f.getWorkload() >= 6) {
        if (!anyOver) { std::cout << "  Overloaded Faculty (>=6 exams):\n"; anyOver = true; }
        std::cout << "    * " << f.name << " (" << f.facultyId << "): " << f.getWorkload() << " exams\n";
    }
    Utils::resetColor();
    if (!anyOver) Utils::printSuccess("No overloaded faculty members.");
    Utils::pauseForEnter();
}

void Analytics::showDashboard() {
    Utils::clearScreen();
    Utils::printHeader("  ANALYTICS DASHBOARD", 62);

    auto students  = studentMgr_.loadAll();
    auto faculty   = facultyMgr_.loadAll();
    auto halls     = hallMgr_.loadAll();
    int total      = sched_.getTotalCount();
    int scheduled  = sched_.getScheduledCount();
    int completed  = sched_.getCompletedCount();
    int pending    = sched_.getPendingCount();
    int qualScore  = computeQualityScore();

    std::cout << "\n";
    Utils::setColor(COLOR_BORDER);
    std::cout << "  \xC9" << std::string(60, '\xCD') << "\xBB\n";

    auto statRow = [](const std::string& label, int val, int color) {
        Utils::setColor(COLOR_BORDER); std::cout << "  \xBA  ";
        Utils::setColor(CLR_WHITE); std::cout << std::left << std::setw(26) << label;
        Utils::setColor(color); std::cout << std::right << std::setw(8) << val;
        Utils::setColor(COLOR_BORDER); std::cout << std::string(24, ' ') << "\xBA\n";
        Utils::resetColor();
    };

    statRow("Total Students",     (int)students.size(), CLR_CYAN);
    statRow("Total Faculty",      (int)faculty.size(),  CLR_CYAN);
    statRow("Total Halls",        (int)halls.size(),    CLR_CYAN);
    statRow("Total Exams",        total,                CLR_WHITE);
    statRow("Scheduled Exams",    scheduled,            CLR_YELLOW);
    statRow("Upcoming Exams",     pending,              CLR_GREEN);
    statRow("Completed Exams",    completed,            CLR_DARK_GRAY);

    Utils::setColor(COLOR_BORDER);
    std::cout << "  \xC7" << std::string(60, '\xC4') << "\xB6\n";
    Utils::setColor(COLOR_BORDER); std::cout << "  \xBA  ";
    Utils::setColor(CLR_WHITE); std::cout << std::left << std::setw(26) << "Schedule Quality Score";
    int qColor = qualScore >= 80 ? CLR_GREEN : (qualScore >= 50 ? CLR_YELLOW : CLR_RED);
    Utils::setColor(qColor); std::cout << std::right << std::setw(8) << (std::to_string(qualScore) + "/100");
    Utils::setColor(COLOR_BORDER); std::cout << std::string(22, ' ') << "\xBA\n";
    Utils::setColor(COLOR_BORDER);
    std::cout << "  \xC8" << std::string(60, '\xCD') << "\xBC\n\n";
    Utils::resetColor();

    Utils::setColor(CLR_CYAN);
    std::cout << "  Quick Visualization:\n\n";
    Utils::resetColor();
    printAsciiBar("Students",       (double)students.size(), (double)std::max(1,(int)students.size()), 30, CLR_CYAN);
    printAsciiBar("Faculty",        (double)faculty.size(),  (double)std::max(1,(int)faculty.size()), 30, CLR_MAGENTA);
    printAsciiBar("Upcoming Exams", (double)pending,         (double)std::max(1, total), 30, CLR_GREEN);
    printAsciiBar("Completed Exams",(double)completed,       (double)std::max(1, total), 30, CLR_GRAY);
    printAsciiBar("Quality Score",  (double)qualScore,       100.0, 30, qColor);

    Utils::pauseForEnter();
}

void Analytics::menu(const std::vector<std::string>& breadcrumb) {
    while (true) {
        Utils::clearScreen();
        auto bc = breadcrumb; bc.push_back("Analytics");
        Utils::printBreadcrumb(bc);
        Utils::printHeader("  ANALYTICS DASHBOARD", 62);
        Utils::setColor(CLR_WHITE);
        std::cout << "\n    [1]  Overview Dashboard\n"
                     "    [2]  Schedule Quality Score\n"
                     "    [3]  Exam Pressure Meter\n"
                     "    [4]  Hall Utilization Analysis\n"
                     "    [5]  Faculty Workload Analysis\n"
                     "    [0]  Back\n\n";
        int ch = Utils::getMenuChoice("  Enter choice: ", 0, 5);
        switch (ch) {
            case 1: showDashboard();           break;
            case 2: showScheduleQualityScore(); break;
            case 3: showExamPressureMeter();   break;
            case 4: showHallUtilization();     break;
            case 5: showFacultyWorkload();     break;
            case 0: return;
        }
    }
}