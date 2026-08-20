#include "FileManager.h"
#include "utils.h"
#include <windows.h>
#include <shlwapi.h>
#include <fstream>
#include <sstream>
#include <iostream>

std::vector<std::string> FileManager::loadLines(const std::string& filepath) {
    std::vector<std::string> lines;
    std::ifstream f(filepath);
    if (!f.is_open()) return lines;
    std::string line;
    while (std::getline(f, line)) {
        if (!line.empty() && line[0] != '#') lines.push_back(line);
    }
    return lines;
}

bool FileManager::saveLines(const std::string& filepath, const std::vector<std::string>& lines) {
    ensureDir(DATA_DIR);
    std::ofstream f(filepath, std::ios::trunc);
    if (!f.is_open()) return false;
    for (auto& l : lines) f << l << '\n';
    return true;
}

bool FileManager::appendLine(const std::string& filepath, const std::string& line) {
    ensureDir(DATA_DIR);
    std::ofstream f(filepath, std::ios::app);
    if (!f.is_open()) return false;
    f << line << '\n';
    return true;
}

std::string FileManager::readFile(const std::string& filepath) {
    std::ifstream f(filepath);
    if (!f.is_open()) return "";
    std::ostringstream ss; ss << f.rdbuf();
    return ss.str();
}

bool FileManager::writeFile(const std::string& filepath, const std::string& content) {
    ensureDir(DATA_DIR);
    std::ofstream f(filepath, std::ios::trunc);
    if (!f.is_open()) return false;
    f << content;
    return true;
}

bool FileManager::fileExists(const std::string& filepath) {
    std::ifstream f(filepath);
    return f.good();
}

void FileManager::ensureDir(const std::string& dir) {
    CreateDirectoryA(dir.c_str(), nullptr);
}

int FileManager::getNextId(const std::string& filepath) {
    return (int)loadLines(filepath).size() + 1;
}

bool FileManager::copyDir(const std::string& src, const std::string& dst) {
    ensureDir(dst);
    std::string pattern = src + "*";
    WIN32_FIND_DATAA fd;
    HANDLE hFind = FindFirstFileA(pattern.c_str(), &fd);
    if (hFind == INVALID_HANDLE_VALUE) return false;
    bool ok = true;
    do {
        std::string name(fd.cFileName);
        if (name == "." || name == "..") continue;
        std::string srcFile = src + name;
        std::string dstFile = dst + name;
        if (!CopyFileA(srcFile.c_str(), dstFile.c_str(), FALSE)) ok = false;
    } while (FindNextFileA(hFind, &fd));
    FindClose(hFind);
    return ok;
}

std::vector<std::string> FileManager::listFiles(const std::string& dir, const std::string& ext) {
    std::vector<std::string> files;
    std::string pattern = dir + "*" + ext;
    WIN32_FIND_DATAA fd;
    HANDLE hFind = FindFirstFileA(pattern.c_str(), &fd);
    if (hFind == INVALID_HANDLE_VALUE) return files;
    do {
        files.push_back(dir + std::string(fd.cFileName));
    } while (FindNextFileA(hFind, &fd));
    FindClose(hFind);
    return files;
}

bool FileManager::backupData() {
    return copyDir(DATA_DIR, BACKUP_DIR);
}

bool FileManager::restoreData() {
    return copyDir(BACKUP_DIR, DATA_DIR);
}

bool FileManager::resetData() {
    auto files = listFiles(DATA_DIR, ".dat");
    for (auto& f : files) {
        if (f.find("admin_creds") != std::string::npos) continue;
        std::ofstream ofs(f, std::ios::trunc);
    }
    return true;
}

void FileManager::initialize() {
    ensureDir(DATA_DIR);
    ensureDir(BACKUP_DIR);
    ensureDir(REPORT_DIR);

    if (!fileExists(FILE_ADMIN_CREDS)) {
        appendLine(FILE_ADMIN_CREDS, "admin|admin123");
    }
}