// Language configuration registry
const LANGUAGES = {
  python: {
    id: "python",
    name: "Python",
    icon: `<svg viewBox="0 0 24 24" width="36" height="36" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" xmlns="http://www.w3.org/2000/svg">
      <path d="M8 8.5V7a3 3 0 0 1 3-3h2a3 3 0 0 1 3 3v3H9.5"/>
      <path d="M16 15.5V17a3 3 0 0 1-3 3h-2a3 3 0 0 1-3-3v-3h6.5"/>
      <circle cx="11" cy="6" r="0.7" fill="currentColor"/>
      <circle cx="13" cy="18" r="0.7" fill="currentColor"/>
    </svg>`,
    monacoId: "python",
    extension: ".py",
    color: "#3776ab",
    gradient: "linear-gradient(135deg, #3776ab, #ffde57)",
    dataFile: "data/python-bugs.json",
    judge0Id: 92,
    version: "3.11",
    fileTemplate: (name) =>
      `# ${name}\n\ndef main():\n    pass\n\nif __name__ == "__main__":\n    main()\n`,
    commentToken: "#",
    runCommand: "python3 {file}",
    lintRules: ["pep8", "pyflakes"],
    order: 1,
  },
  c: {
    id: "c",
    name: "C",
    icon: `<svg viewBox="0 0 24 24" width="36" height="36" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" xmlns="http://www.w3.org/2000/svg">
      <path d="M16 8a5.5 5.5 0 1 0 0 8"/>
    </svg>`,
    monacoId: "c",
    extension: ".c",
    color: "#00599c",
    gradient: "linear-gradient(135deg, #00599c, #659ad2)",
    dataFile: "data/c-bugs.json",
    judge0Id: 103,
    version: "GCC 14.1.0",
    fileTemplate: (name) =>
      `// ${name}\n#include <stdio.h>\n\nint main(void) {\n    return 0;\n}\n`,
    commentToken: "//",
    runCommand: "gcc {file} -o out && ./out",
    lintRules: ["cppcheck"],
    order: 2,
  },
  cpp: {
    id: "cpp",
    name: "C++",
    icon: `<svg viewBox="0 0 24 24" width="36" height="36" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" xmlns="http://www.w3.org/2000/svg">
      <path d="M12 8a4.5 4.5 0 1 0 0 8"/>
      <path d="M15 12h4M17 10v4" stroke="currentColor" stroke-width="1.8"/>
    </svg>`,
    monacoId: "cpp",
    extension: ".cpp",
    color: "#00599c",
    gradient: "linear-gradient(135deg, #004482, #00599c)",
    dataFile: "data/cpp-bugs.json",
    judge0Id: 105,
    version: "GCC 14.1.0",
    fileTemplate: (name) =>
      `// ${name}\n#include <iostream>\n\nint main() {\n    return 0;\n}\n`,
    commentToken: "//",
    runCommand: "g++ {file} -o out && ./out",
    lintRules: ["cppcheck", "clang-tidy"],
    order: 3,
  },
  java: {
    id: "java",
    name: "Java",
    icon: `<svg viewBox="0 0 24 24" width="36" height="36" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" xmlns="http://www.w3.org/2000/svg">
      <path d="M17 8h1a4 4 0 1 1 0 8h-1"/>
      <path d="M3 8h14v9a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4V8z"/>
      <path d="M6 2c0 2-2 2-2 4"/>
      <path d="M10 2c0 2-2 2-2 4"/>
    </svg>`,
    monacoId: "java",
    extension: ".java",
    color: "#ed8b00",
    gradient: "linear-gradient(135deg, #ed8b00, #5382a1)",
    dataFile: "data/java-bugs.json",
    judge0Id: 91,
    version: "JDK 17.0.6",
    fileTemplate: (name) =>
      `// ${name}\npublic class Main {\n    public static void main(String[] args) {\n    }\n}\n`,
    commentToken: "//",
    runCommand: "javac {file} && java Main",
    lintRules: ["checkstyle"],
    order: 4,
  },
};
