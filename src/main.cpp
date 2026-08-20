#include <windows.h>
#include <iostream>
#include <string>
#include <vector>

#include "utils.h"
#include "FileManager.h"
#include "Login.h"
#include "Student.h"
#include "Faculty.h"
#include "Subject.h"
#include "Hall.h"
#include "Scheduler.h"
#include "SeatArrangement.h"
#include "ReportManager.h"
#include "Analytics.h"
#include "NotificationCenter.h"
#include "Settings.h"

void runAdminDashboard(LoginSession& session);
void runStudentDashboard(LoginSession& session);
void showAdminQuickStats();

void showAdminQuickStats() {
    StudentManager  sm;
    FacultyManager  fm;
    SubjectManager  subm;
    HallManager     hm;
    Scheduler       sch;
    NotificationCenter nc;

    int unread = nc.getUnreadCount();

    Utils::setColor(COLOR_BORDER);
    std::cout << "  \xC9" << std::string(62, '\xCD') << "\xBB\n";

    auto statLine = [](const std::string& label, int val, int color) {
        Utils::setColor(COLOR_BORDER); std::cout << "  \xBA  ";
        Utils::setColor(CLR_DARK_GRAY); std::cout << std::left << std::setw(22) << label;
        Utils::setColor(color); std::cout << std::right << std::setw(6) << val;
        Utils::setColor(COLOR_BORDER); std::cout << std::string(32, ' ') << "\xBA\n";
        Utils::resetColor();
    };

    statLine("Students",         sm.getTotalCount(),      CLR_CYAN);
    statLine("Faculty",          fm.getTotalCount(),      CLR_CYAN);
    statLine("Subjects",         subm.getTotalCount(),    CLR_CYAN);
    statLine("Halls",            hm.getTotalCount(),      CLR_CYAN);
    statLine("Total Exams",      sch.getTotalCount(),     CLR_WHITE);
    statLine("Upcoming Exams",   sch.getPendingCount(),   CLR_GREEN);
    statLine("Completed Exams",  sch.getCompletedCount(), CLR_DARK_GRAY);
    if (unread > 0) statLine("Unread Notifs",  unread, CLR_YELLOW);

    Utils::setColor(COLOR_BORDER);
    std::cout << "  \xC8" << std::string(62, '\xCD') << "\xBC\n\n";
    Utils::resetColor();
}

void runAdminDashboard(LoginSession& session) {
    while (true) {
        Utils::clearScreen();
        Utils::printBreadcrumb({"Home", "Admin Dashboard"});
        Utils::printHeader("  ADMINISTRATOR DASHBOARD", 62);

        std::cout << "\n";
        showAdminQuickStats();

        Utils::setColor(CLR_CYAN);
        std::cout << "  Quick Stats  ";
        Utils::setColor(CLR_DARK_GRAY);
        std::cout << "| Logged in as: ";
        Utils::setColor(CLR_YELLOW);
        std::cout << session.userName;
        Utils::setColor(CLR_DARK_GRAY);
        std::cout << "  |  " << Utils::getCurrentDate() << "  " << Utils::getCurrentTime() << "\n\n";
        Utils::resetColor();

        Utils::setColor(CLR_WHITE);
        std::cout << "    [1]   Student Management\n"
                     "    [2]   Faculty Management\n"
                     "    [3]   Subject Management\n"
                     "    [4]   Hall Management\n"
                     "    [5]   Exam Scheduling\n"
                     "    [6]   Seat Arrangement\n"
                     "    [7]   Reports\n"
                     "    [8]   Analytics Dashboard\n"
                     "    [9]   Notification Center\n"
                     "    [10]  Settings\n"
                     "    [0]   Logout\n\n";
        Utils::resetColor();

        int ch = Utils::getMenuChoice("  Enter choice: ", 0, 10);

        StudentManager  studentMgr;
        FacultyManager  facultyMgr;
        SubjectManager  subjectMgr;
        HallManager     hallMgr;
        Scheduler       scheduler;
        SeatArrangement seatMgr;
        ReportManager   reportMgr;
        Analytics       analytics;
        NotificationCenter nc;
        Settings        settings;

        switch (ch) {
            case 1:  studentMgr.menu({"Home"});           break;
            case 2:  facultyMgr.menu({"Home"});           break;
            case 3:  subjectMgr.menu({"Home"});           break;
            case 4:  hallMgr.menu({"Home"});              break;
            case 5:  scheduler.menu({"Home"});            break;
            case 6:  seatMgr.menu({"Home"});              break;
            case 7:  reportMgr.menu({"Home"});            break;
            case 8:  analytics.menu({"Home"});            break;
            case 9:  nc.menu({"Home"});                   break;
            case 10: settings.adminMenu({"Home"});        break;
            case 0:
                if (Utils::getConfirmation("  Log out?")) {
                    Utils::printSuccess("Logged out. Goodbye, " + session.userName + "!");
                    Utils::pause(1000);
                    session.role = UserRole::NONE;
                    return;
                }
                break;
        }
    }
}

void runStudentDashboard(LoginSession& session) {
    StudentManager sm;
    Scheduler      sch;
    SeatArrangement seatMgr;
    Settings       settings;

    while (true) {
        Utils::clearScreen();
        Utils::printBreadcrumb({"Home", "Student Dashboard"});
        Utils::printHeader("  STUDENT DASHBOARD", 62);

        Student student = sm.findById(session.userId);

        Utils::setColor(CLR_YELLOW);
        std::cout << "\n  Welcome, " << student.name << "!\n";
        Utils::setColor(CLR_DARK_GRAY);
        std::cout << "  " << student.department << " | Semester " << student.semester
                  << " | Section " << student.section << "\n\n";
        Utils::resetColor();

        auto upcomingExams = sch.getExamsForStudent(student.department, student.semester);
        if (!upcomingExams.empty()) {
            Utils::setColor(CLR_CYAN);
            std::cout << "  Upcoming Exams:\n";
            Utils::resetColor();
            std::vector<Utils::Column> cols = {
                {"Subject",22}, {"Date",12}, {"Time",7},
                {"Hall",8}, {"Seat No",8}, {"Countdown",16}
            };
            Utils::printTableHeader(cols);
            for (auto& e : upcomingExams) {
                if (!e.isUpcoming()) continue;
                std::string seat = seatMgr.getSeatForStudent(e.examId, session.userId);
                int days = Utils::daysUntil(e.date);
                Utils::setColor(days <= 3 ? CLR_RED : (days <= 7 ? CLR_YELLOW : CLR_GREEN));
                Utils::printTableRow({e.subjectName, e.date, e.time,
                    e.hallNumber, seat, Utils::formatCountdown(days)}, cols);
                Utils::resetColor();
            }
            Utils::printTableFooter(cols);
            std::cout << "\n";
        } else {
            Utils::printInfo("No exams scheduled for your semester.");
        }

        Utils::setColor(CLR_WHITE);
        std::cout << "\n    [1]  View My Profile\n"
                     "    [2]  View All My Exams\n"
                     "    [3]  View Seating Plan for an Exam\n"
                     "    [4]  Settings (Change Password)\n"
                     "    [0]  Logout\n\n";
        Utils::resetColor();

        int ch = Utils::getMenuChoice("  Enter choice: ", 0, 4);

        switch (ch) {
            case 1:
                sm.viewStudent(session.userId);
                break;
            case 2: {
                Utils::clearScreen();
                Utils::printHeader("  MY EXAM SCHEDULE", 62);
                std::vector<Utils::Column> cols = {
                    {"Exam ID",8}, {"Subject",22}, {"Date",12}, {"Time",7},
                    {"Hall",8}, {"Duration",8,true}, {"Status",10}
                };
                std::cout << "\n";
                Utils::printTableHeader(cols);
                auto allExams = sch.getExamsForStudent(student.department, student.semester);
                for (auto& e : allExams) {
                    if (e.isUpcoming()) Utils::setColor(CLR_GREEN);
                    else if (e.isCompleted()) Utils::setColor(CLR_DARK_GRAY);
                    Utils::printTableRow({e.examId, e.subjectName, e.date, e.time,
                        e.hallNumber, std::to_string(e.durationMins)+"min", e.statusStr()}, cols);
                    Utils::resetColor();
                }
                Utils::printTableFooter(cols);
                Utils::pauseForEnter();
                break;
            }
            case 3: {
                std::string eid = Utils::getString("  Enter Exam ID: ");
                seatMgr.viewSeatingPlan(eid);
                break;
            }
            case 4:
                settings.studentMenu({"Home"}, session.userId);
                break;
            case 0:
                if (Utils::getConfirmation("  Log out?")) {
                    Utils::printSuccess("Logged out. Goodbye, " + session.userName + "!");
                    Utils::pause(800);
                    session.role = UserRole::NONE;
                    return;
                }
                break;
        }
    }
}

int main() {
    SetConsoleTitle(TEXT("ExamMaster Pro - Intelligent University Examination System"));
    HANDLE hConsole = GetStdHandle(STD_OUTPUT_HANDLE);
    SMALL_RECT rect = {0, 0, 99, 39};
    SetConsoleWindowInfo(hConsole, TRUE, &rect);
    COORD bufSize = {100, 1000};
    SetConsoleScreenBufferSize(hConsole, bufSize);
    SetConsoleOutputCP(437);

    FileManager::initialize();
    Utils::showWelcomeScreen();

    while (true) {
        Login loginSystem;
        LoginSession session = loginSystem.attemptLogin();

        if (session.role == UserRole::NONE) {
            Utils::clearScreen();
            Utils::printLogo();
            Utils::printCentered("Thank you for using ExamMaster Pro!", 62, CLR_YELLOW);
            Utils::printCentered("Goodbye!", 62, CLR_CYAN);
            std::cout << "\n\n";
            Utils::resetColor();
            Utils::pause(1500);
            break;
        }

        if (session.role == UserRole::ADMIN) {
            runAdminDashboard(session);
        } else if (session.role == UserRole::STUDENT) {
            runStudentDashboard(session);
        }
    }
    return 0;
}