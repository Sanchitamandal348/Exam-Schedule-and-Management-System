#pragma once
#ifndef SETTINGS_H
#define SETTINGS_H

#include <string>
#include "utils.h"

class Settings {
public:
    Settings();
    void menu(const std::vector<std::string>& breadcrumb);
    void adminMenu(const std::vector<std::string>& breadcrumb);
    void studentMenu(const std::vector<std::string>& breadcrumb, const std::string& studentId);
    void changeAdminPassword();
    void changeStudentPassword(const std::string& studentId);
    void backupData();
    void restoreData();
    void systemReset();
};

#endif // SETTINGS_H