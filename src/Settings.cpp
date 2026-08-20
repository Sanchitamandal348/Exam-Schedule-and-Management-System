#include "Settings.h"
#include "FileManager.h"
#include "Login.h"
#include "Student.h"
#include <iostream>

Settings::Settings() {}

void Settings::changeAdminPassword() {
    Utils::clearScreen();
    Utils::printHeader("  CHANGE ADMIN PASSWORD", 62);
    std::cout << "\n";
    std::string oldPass = Utils::getPassword("  Current Password  : ");
    std::string newPass = Utils::getPassword("  New Password      : ");
    std::string confirm = Utils::getPassword("  Confirm Password  : ");
    if (newPass != confirm) {
        Utils::printError("Passwords do not match."); Utils::pauseForEnter(); return;
    }
    if (newPass.size() < 6) {
        Utils::printError("Password must be at least 6 characters."); Utils::pauseForEnter(); return;
    }
    Login login;
    if (login.changeAdminPassword(oldPass, newPass)) {
        Utils::printSuccess("Admin password changed successfully.");
    } else {
        Utils::printError("Current password is incorrect.");
    }
    Utils::pauseForEnter();
}

void Settings::changeStudentPassword(const std::string& studentId) {
    Utils::clearScreen();
    Utils::printHeader("  CHANGE PASSWORD", 62);
    std::cout << "\n";
    StudentManager sm;
    auto students = sm.loadAll();
    int idx = -1;
    for (int i = 0; i < (int)students.size(); i++)
        if (students[i].studentId == studentId) { idx = i; break; }
    if (idx == -1) { Utils::printError("Student not found."); Utils::pauseForEnter(); return; }

    std::string oldPass = Utils::getPassword("  Current Password  : ");
    if (students[idx].password != oldPass) {
        Utils::printError("Current password is incorrect."); Utils::pauseForEnter(); return;
    }
    std::string newPass = Utils::getPassword("  New Password      : ");
    std::string confirm = Utils::getPassword("  Confirm Password  : ");
    if (newPass != confirm) {
        Utils::printError("Passwords do not match."); Utils::pauseForEnter(); return;
    }
    if (newPass.size() < 6) {
        Utils::printError("Password must be at least 6 characters."); Utils::pauseForEnter(); return;
    }
    students[idx].password = newPass;
    if (sm.saveAll(students)) Utils::printSuccess("Password changed successfully.");
    else Utils::printError("Failed to save.");
    Utils::pauseForEnter();
}

void Settings::backupData() {
    Utils::clearScreen();
    Utils::printHeader("  DATA BACKUP", 62);
    std::cout << "\n";
    Utils::printInfo("This will copy all data files to the data_backup/ folder.");
    if (Utils::getConfirmation("  Proceed with backup?")) {
        Utils::showSpinner("  Creating backup...", 1500);
        if (FileManager::backupData()) {
            Utils::printSuccess("Backup created successfully in data_backup/ folder.");
        } else {
            Utils::printError("Backup failed. Check if data/ folder exists.");
        }
    } else {
        Utils::printWarning("Backup cancelled.");
    }
    Utils::pauseForEnter();
}

void Settings::restoreData() {
    Utils::clearScreen();
    Utils::printHeader("  DATA RESTORE", 62);
    std::cout << "\n";
    Utils::printWarning("This will OVERWRITE current data with backup data!");
    if (Utils::getConfirmation("  Are you sure you want to restore from backup?")) {
        if (Utils::getConfirmation("  FINAL CONFIRMATION: Restore data?")) {
            Utils::showSpinner("  Restoring data...", 1500);
            if (FileManager::restoreData()) {
                Utils::printSuccess("Data restored successfully.");
            } else {
                Utils::printError("Restore failed. Check if data_backup/ folder exists.");
            }
        } else Utils::printWarning("Restore cancelled.");
    } else Utils::printWarning("Restore cancelled.");
    Utils::pauseForEnter();
}

void Settings::systemReset() {
    Utils::clearScreen();
    Utils::printHeader("  SYSTEM RESET", 62);
    std::cout << "\n";
    Utils::setColor(CLR_RED);
    std::cout << "  !!!  WARNING  !!!\n\n"
                 "  This will DELETE all students, faculty, subjects, halls,\n"
                 "  exams, seats, and notifications. Admin credentials are kept.\n\n";
    Utils::resetColor();
    if (Utils::getConfirmation("  Are you ABSOLUTELY sure you want to reset?")) {
        if (Utils::getConfirmation("  Type confirmation - Reset ALL data?")) {
            Utils::showSpinner("  Resetting system...", 2000);
            if (FileManager::resetData()) {
                Utils::printSuccess("System reset complete. All data cleared.");
            } else {
                Utils::printError("Reset failed.");
            }
        } else Utils::printWarning("Reset cancelled.");
    } else Utils::printWarning("Reset cancelled.");
    Utils::pauseForEnter();
}

void Settings::adminMenu(const std::vector<std::string>& breadcrumb) {
    while (true) {
        Utils::clearScreen();
        auto bc = breadcrumb; bc.push_back("Settings");
        Utils::printBreadcrumb(bc);
        Utils::printHeader("  SETTINGS", 62);
        Utils::setColor(CLR_WHITE);
        std::cout << "\n    [1]  Change Admin Password\n"
                     "    [2]  Backup Data\n"
                     "    [3]  Restore Data from Backup\n"
                     "    [4]  System Reset\n"
                     "    [0]  Back\n\n";
        int ch = Utils::getMenuChoice("  Enter choice: ", 0, 4);
        switch (ch) {
            case 1: changeAdminPassword(); break;
            case 2: backupData();          break;
            case 3: restoreData();         break;
            case 4: systemReset();         break;
            case 0: return;
        }
    }
}

void Settings::studentMenu(const std::vector<std::string>& breadcrumb, const std::string& studentId) {
    while (true) {
        Utils::clearScreen();
        auto bc = breadcrumb; bc.push_back("Settings");
        Utils::printBreadcrumb(bc);
        Utils::printHeader("  STUDENT SETTINGS", 62);
        Utils::setColor(CLR_WHITE);
        std::cout << "\n    [1]  Change Password\n"
                     "    [0]  Back\n\n";
        int ch = Utils::getMenuChoice("  Enter choice: ", 0, 1);
        switch (ch) {
            case 1: changeStudentPassword(studentId); break;
            case 0: return;
        }
    }
}