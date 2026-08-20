#pragma once
#ifndef LOGIN_H
#define LOGIN_H

#include <string>

enum class UserRole { NONE, ADMIN, STUDENT };

struct LoginSession {
    UserRole role = UserRole::NONE;
    std::string userId;
    std::string userName;
};

class Login {
public:
    Login();
    LoginSession attemptLogin();
    bool changeAdminPassword(const std::string& oldPass, const std::string& newPass);
    bool verifyAdmin(const std::string& username, const std::string& password);
    std::string getAdminUsername() const;
    void showLoginScreen();

private:
    std::string adminUsername_;
    std::string adminPassword_;
    void loadAdminCreds();
    void saveAdminCreds();
    LoginSession tryAdminLogin();
    LoginSession tryStudentLogin();
};

#endif // LOGIN_H