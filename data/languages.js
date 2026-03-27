// Language configuration registry
const LANGUAGES = {
  python: {
    id: 'python',
    name: 'Python',
    icon: '🐍',
    monacoId: 'python',
    extension: '.py',
    color: '#3776ab',
    gradient: 'linear-gradient(135deg, #3776ab, #ffde57)',
    dataFile: 'data/python-bugs.json',
    judge0Id: 71  // Python 3
  },
  c: {
    id: 'c',
    name: 'C',
    icon: '⚙️',
    monacoId: 'c',
    extension: '.c',
    color: '#00599c',
    gradient: 'linear-gradient(135deg, #00599c, #659ad2)',
    dataFile: 'data/c-bugs.json',
    judge0Id: 50  // C (GCC 9.2.0)
  },
  cpp: {
    id: 'cpp',
    name: 'C++',
    icon: '⚡',
    monacoId: 'cpp',
    extension: '.cpp',
    color: '#00599c',
    gradient: 'linear-gradient(135deg, #004482, #00599c)',
    dataFile: 'data/cpp-bugs.json',
    judge0Id: 54  // C++ (GCC 9.2.0)
  },
  java: {
    id: 'java',
    name: 'Java',
    icon: '☕',
    monacoId: 'java',
    extension: '.java',
    color: '#ed8b00',
    gradient: 'linear-gradient(135deg, #ed8b00, #5382a1)',
    dataFile: 'data/java-bugs.json',
    judge0Id: 62  // Java (OpenJDK 13)
  }
};
