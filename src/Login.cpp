#include "Login.h"
#include "FileManager.h"
#include "utils.h"
#include <iostream>
#include <fstream>
#include <vector>

Login::Login() {
    loadAdminCreds();
}

void Login::loadAdminCreds() {
    auto lines = FileManager::loadLines(FILE_ADMIN_CREDS);
    if (!lines.empty()) {
        auto parts = Utils::split(lines[0], '|');
        if (parts.size() >= 2) {
            adminUsername_ = parts[0];
            adminPassword_ = parts[1];
        }
    }
    if (adminUsername_.empty()) { adminUsername_ = "admin"; adminPassword_ = "admin123"; }
}

void Login::saveAdminCreds() {
    FileManager::saveLines(FILE_ADMIN_CREDS, { adminUsername_ + "|" + adminPassword_ });
}

std::string Login::getAdminUsername() const { return adminUsername_; }

bool Login::verifyAdmin(const std::string& username, const std::string& password) {
    return username == adminUsername_ && password == adminPassword_;
}

bool Login::changeAdminPassword(const std::string& oldPass, const std::string& newPass) {
    if (oldPass != adminPassword_) return false;
    adminPassword_ = newPass;
    saveAdminCreds();
    return true;
}

void Login::showLoginScreen() {
    Utils::clearScreen();
    Utils::printHeader("  E X A M M A S T E R   P R O  -  LOGIN", 62);
    Utils::setColor(CLR_DARK_GRAY);
    std::cout << "\n";
    Utils::setColor(CLR_CYAN);
    std::cout << "  Select Login Type:\n\n";
    Utils::setColor(CLR_WHITE);
    std::cout << "    [1]  Administrator Login\n";
    std::cout << "    [2]  Student Login\n";
    std::cout << "    [0]  Exit\n\n";
    Utils::resetColor();
}

LoginSession Login::tryAdminLogin() {
    LoginSession sess;
    Utils::clearScreen();
    Utils::printHeader("  ADMINISTRATOR LOGIN", 62);
    std::cout << "\n";
    std::string user = Utils::getString("Username : ");
    std::string pass = Utils::getPassword("Password : ");
    if (verifyAdmin(user, pass)) {
        sess.role = UserRole::ADMIN;
        sess.userId = "admin";
        sess.userName = "Administrator";
        Utils::printSuccess("Login successful! Welcome, Administrator.");
        Utils::pause(1000);
    } else {
        Utils::printError("Invalid username or password.");
        Utils::pause(1500);
    }
    return sess;
}

LoginSession Login::tryStudentLogin() {
    LoginSession sess;
    Utils::clearScreen();
    Utils::printHeader("  STUDENT LOGIN", 62);
    std::cout << "\n";
    std::string email = Utils::getString("Email    : ");
    std::string pass  = Utils::getPassword("Password : ");

    auto lines = FileManager::loadLines(FILE_STUDENTS);
    for (auto& line : lines) {
        auto parts = Utils::split(line, '|');
        if (parts.size() >= 9 && parts[6] == email && parts[8] == pass) {
            sess.role = UserRole::STUDENT;
            sess.userId = parts[0];
            sess.userName = parts[2];
            Utils::printSuccess("Login successful! Welcome, " + parts[2] + ".");
            Utils::pause(1000);
            return sess;
        }
    }
    Utils::printError("Invalid email or password.");
    Utils::pause(1500);
    return sess;
}

LoginSession Login::attemptLogin() {
    int attempts = 0;
    while (attempts < 3) {
        showLoginScreen();
        int choice = Utils::getMenuChoice("  Enter choice: ", 0, 2);
        if (choice == 0) {
            LoginSession s; s.role = UserRole::NONE; return s;
        } else if (choice == 1) {
            auto s = tryAdminLogin();
            if (s.role != UserRole::NONE) return s;
        } else {
            auto s = tryStudentLogin();
            if (s.role != UserRole::NONE) return s;
        }
        attempts++;
        if (attempts >= 3) {
            Utils::printError("Too many failed attempts. Exiting.");
            Utils::pause(2000);
        }
    }
    LoginSession s; return s;
}