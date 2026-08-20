#pragma once
#ifndef FILEMANAGER_H
#define FILEMANAGER_H

#include <string>
#include <vector>
#include <fstream>
#include <functional>

#define DATA_DIR    "data\\"
#define BACKUP_DIR  "data_backup\\"
#define REPORT_DIR  "reports\\"

#define FILE_STUDENTS      DATA_DIR "students.dat"
#define FILE_FACULTY       DATA_DIR "faculty.dat"
#define FILE_SUBJECTS      DATA_DIR "subjects.dat"
#define FILE_HALLS         DATA_DIR "halls.dat"
#define FILE_EXAMS         DATA_DIR "exams.dat"
#define FILE_SEATS         DATA_DIR "seats.dat"
#define FILE_NOTIFICATIONS DATA_DIR "notifications.dat"
#define FILE_ADMIN_CREDS   DATA_DIR "admin_creds.dat"
#define FILE_SETTINGS      DATA_DIR "settings.dat"

class FileManager {
public:
    static std::vector<std::string> loadLines(const std::string& filepath);
    static bool saveLines(const std::string& filepath, const std::vector<std::string>& lines);
    static bool appendLine(const std::string& filepath, const std::string& line);
    static std::string readFile(const std::string& filepath);
    static bool writeFile(const std::string& filepath, const std::string& content);
    static bool fileExists(const std::string& filepath);
    static void ensureDir(const std::string& dir);
    static bool backupData();
    static bool restoreData();
    static bool resetData();
    static void initialize();
    static int getNextId(const std::string& filepath);

private:
    static bool copyDir(const std::string& src, const std::string& dst);
    static std::vector<std::string> listFiles(const std::string& dir, const std::string& ext);
};

#endif // FILEMANAGER_H