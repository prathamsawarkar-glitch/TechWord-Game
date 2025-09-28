// Game State Management
class CrosswordGame {
    constructor() {
        this.currentScreen = 'start';
        this.playerName = '';
        this.selectedSubject = '';
        this.selectedDifficulty = '';
        this.gameData = null;
        this.timer = null;
        this.startTime = null;
        this.isPaused = false;
        this.isSoundEnabled = true;
        this.currentTheme = 'light';
        this.currentDirection = 'across';
        this.hintLimit = 3;
        this.hintCount = 0;

        this.initializeEventListeners();
        this.loadTheme();
        this.loadLeaderboard();
        this.lastResult = {
            score: 0,
            time: '00:00',
            subject: '',
            difficulty: '',
            name: ''
        };
    }

    // Initialize all event listeners
    initializeEventListeners() {
        // Start screen
        document.getElementById('startBtn').addEventListener('click', () => this.showScreen('registration'));
        document.getElementById('themeToggle').addEventListener('click', () => this.toggleTheme());

        // Registration screen
        document.getElementById('registrationForm').addEventListener('submit', (e) => this.handleRegistration(e));
        document.getElementById('backToStart').addEventListener('click', () => this.showScreen('start'));

        // Subject selection
        document.querySelectorAll('.subject-card').forEach(card => {
            card.addEventListener('click', () => this.selectSubject(card));
        });
        document.getElementById('backToRegistration').addEventListener('click', () => this.showScreen('registration'));

        // Difficulty selection
        document.querySelectorAll('.difficulty-card').forEach(card => {
            card.addEventListener('click', () => this.selectDifficulty(card));
        });
        document.getElementById('backToSubject').addEventListener('click', () => this.showScreen('subject'));

        // Game screen
        document.getElementById('pauseGame').addEventListener('click', () => this.pauseGame());
        // sound button removed from UI
        document.getElementById('checkAnswers').addEventListener('click', () => this.checkAnswers());
        document.getElementById('hintBtn').addEventListener('click', () => this.showHint());

        // Clue tabs
        document.querySelectorAll('.tab-btn').forEach(btn => {
            btn.addEventListener('click', () => this.switchClueTab(btn));
        });

        // Pause modal
        document.getElementById('resumeGame').addEventListener('click', () => this.resumeGame());
        document.getElementById('quitGame').addEventListener('click', () => this.quitGame());

        // Confirmation modal
        document.getElementById('confirmCheckAnswers').addEventListener('click', () => this.confirmCheckAnswers());
        document.getElementById('cancelCheckAnswers').addEventListener('click', () => this.cancelCheckAnswers());

        // Score screen
        document.getElementById('playAgain').addEventListener('click', () => this.playAgain());
        document.getElementById('viewLeaderboard').addEventListener('click', () => this.showLeaderboard());
        document.getElementById('backToHome').addEventListener('click', () => this.showScreen('start'));

        // Leaderboard modal
        document.getElementById('closeLeaderboard').addEventListener('click', () => this.hideLeaderboard());
        document.getElementById('leaderboardModal').addEventListener('click', (e) => {
            if (e.target.id === 'leaderboardModal') this.hideLeaderboard();
        });

        // Keyboard navigation
        document.addEventListener('keydown', (e) => this.handleKeyboard(e));
    }

    // Screen navigation
    showScreen(screenName) {
        // Hide all screens
        document.querySelectorAll('.screen').forEach(screen => {
            screen.classList.remove('active');
        });

        // Show target screen
        document.getElementById(screenName + 'Screen').classList.add('active');
        this.currentScreen = screenName;

        // Special handling for different screens
        switch (screenName) {
            case 'game':
                this.startGame();
                break;
            case 'score':
                this.showScore();
                break;
        }
    }

    // Theme management
    toggleTheme() {
        this.currentTheme = this.currentTheme === 'light' ? 'dark' : 'light';
        document.documentElement.setAttribute('data-theme', this.currentTheme);
        localStorage.setItem('theme', this.currentTheme);

        const themeBtn = document.getElementById('themeToggle');
        const icon = themeBtn.querySelector('i');
        const text = themeBtn.textContent.trim();

        if (this.currentTheme === 'dark') {
            icon.className = 'fas fa-sun';
            themeBtn.innerHTML = '<i class="fas fa-sun"></i> Light Mode';
        } else {
            icon.className = 'fas fa-moon';
            themeBtn.innerHTML = '<i class="fas fa-moon"></i> Dark Mode';
        }
    }

    loadTheme() {
        const savedTheme = localStorage.getItem('theme') || 'light';
        this.currentTheme = savedTheme;
        document.documentElement.setAttribute('data-theme', savedTheme);

        const themeBtn = document.getElementById('themeToggle');
        if (this.currentTheme === 'dark') {
            themeBtn.innerHTML = '<i class="fas fa-sun"></i> Light Mode';
        }
    }

    // Registration handling
    handleRegistration(e) {
        e.preventDefault();
        const nameInput = document.getElementById('playerName');
        this.playerName = nameInput.value.trim();

        if (this.playerName) {
            this.showScreen('subject');
        }
    }

    // Subject selection
    selectSubject(card) {
        // Remove previous selection
        document.querySelectorAll('.subject-card').forEach(c => c.classList.remove('selected'));

        // Select new card
        card.classList.add('selected');
        this.selectedSubject = card.dataset.subject;

        // Update difficulty screen text
        const subjectNames = {
            datascience: 'Data Science',
            fundamental: 'Fundamental Data Science',
            engineering: 'Engineering Economy',
            management: 'Industrial Management',
            lifeskills: 'Applied Life Skills',
            environmental: 'Environmental Science'
        };

        document.getElementById('selectedSubject').textContent = subjectNames[this.selectedSubject];

        // Show difficulty screen after a short delay
        setTimeout(() => this.showScreen('difficulty'), 300);
    }

    // Difficulty selection
    selectDifficulty(card) {
        // Remove previous selection
        document.querySelectorAll('.difficulty-card').forEach(c => c.classList.remove('selected'));

        // Select new card
        card.classList.add('selected');
        this.selectedDifficulty = card.dataset.difficulty;

        // Start the game
        setTimeout(() => this.showScreen('game'), 300);
    }

    // Game initialization
    startGame() {
        this.gameData = this.generateCrossword(this.selectedSubject, this.selectedDifficulty);
        this.renderCrossword();
        this.renderClues();
        this.startTimer();
        this.updateGameTitle();
        // reset hint usage each game
        this.hintCount = 0;
        const hintBtn = document.getElementById('hintBtn');
        if (hintBtn) {
            hintBtn.disabled = false;
            hintBtn.innerHTML = '<i class="fas fa-lightbulb"></i> Hint (3 left)';
        }
    }

    // Crossword generation
    generateCrossword(subject, difficulty) {
        const puzzles = this.getPuzzleData(subject, difficulty);
        const selectedPuzzle = puzzles[Math.floor(Math.random() * puzzles.length)];

        return {
            grid: selectedPuzzle.grid,
            words: selectedPuzzle.words,
            clues: selectedPuzzle.clues,
            subject: subject,
            difficulty: difficulty
        };
    }

    // Get puzzle data based on subject and difficulty
    getPuzzleData(subject, difficulty) {
        const puzzleDatabase = {
            datascience: {
                easy: [
                    {
                        grid: [
                            ['D', 'A', 'T', 'A', 'S', 'T', 'R', 'U', 'C', 'T', 'U', 'R', 'E'],
                            ['', 'L', '', '', '', '', '', '', 'I', '', '', '', ''],
                            ['', 'G', 'R', 'A', 'P', 'H', '', '', 'R', 'O', 'O', 'T', ''],
                            ['', 'O', '', '', 'U', '', '', '', 'C', '', '', '', ''],
                            ['', 'R', '', '', 'S', '', '', '', 'U', '', '', '', ''],
                            ['', 'I', '', '', 'H', '', '', '', 'L', '', '', '', ''],
                            ['', 'T', '', '', '', '', '', '', 'A', '', '', '', ''],
                            ['', 'H', '', '', '', '', '', '', 'R', '', '', '', ''],
                            ['', 'M', '', '', '', '', '', '', '', '', '', '', '']
                        ],
                        words: ['DATASTRUCTURE', 'ALGORITHM', 'GRAPH', 'PUSH', 'ROOT', 'CIRCULAR'],
                        clues: {
                            across: [
                                { number: 1, clue: 'What is a way of collecting and organizing data called?', word: 'DATASTRUCTURE' },
                                { number: 2, clue: 'What is a collection of nodes and edges called?', word: 'GRAPH' },
                                { number: 5, clue: 'What is the top-most node of a tree called?', word: 'ROOT' }
                            ],
                            down: [
                                { number: 3, clue: 'What is a step-by-step procedure for solving a problem called?', word: 'ALGORITHM' },
                                { number: 4, clue: 'In a stack, what is the operation to add an element called?', word: 'PUSH' },
                                { number: 6, clue: 'In which type of linked list does the last node point back to the first? ', word: 'CIRCULAR' }
                            ]
                        }
                    }
                ],
                moderate: [
                    {
                        grid: [
                            ['', '', 'M', '', '', '', '', '', '', '', 'I', ''],
                            ['O', 'V', 'E', 'R', 'F', 'L', 'O', 'W', '', '', 'N', ''],
                            ['', '', 'R', '', '', 'E', '', '', '', '', 'S', ''],
                            ['', '', 'G', '', '', 'A', '', '', '', '', 'E', ''],
                            ['', '', 'E', '', '', 'F', '', '', '', '', 'R', ''],
                            ['', '', 'S', '', '', '', '', '', '', '', 'T', ''],
                            ['', '', 'O', '', '', '', '', '', '', '', 'I', ''],
                            ['', '', 'R', '', '', '', '', '', '', '', 'O', ''],
                            ['', '', 'T', 'R', 'A', 'V', 'E', 'R', 'S', 'I', 'N', 'G']
                        ],
                        words: ['OVERFLOW', 'MERGESORT', 'TRAVERSING', 'LEAF', 'INSERTION'],
                        clues: {
                            across: [
                                { number: 1, clue: 'What is the condition called when you try to add an element to a full stack? ', word: 'OVERFLOW' },
                                { number: 2, clue: 'What is the term for visiting every node in a data structure exactly once? ', word: 'TRAVERSING' }
                            ],
                            down: [
                                { number: 3, clue: 'What sorting algorithm uses the "divide and conquer" strategy? ', word: 'MERGESORT' },
                                { number: 4, clue: 'What is a node with no children called?', word: 'LEAF' },
                                { number: 5, clue: 'Which sorting algorithm maintains a sorted sub-list at the beginning of the array?', word: 'INSERTION' }
                            ]
                        }
                    }
                ],
                hard: [
                    {
                        grid: [
                            ['M', 'A', 'C', 'H', 'I', 'N', 'E', 'L', 'E', 'A', 'R', 'N', 'I', 'N', 'G'],
                            ['', '', 'O', '', '', '', '', '', '', '', '', '', 'N', '', ''],
                            ['', '', 'M', '', '', '', '', '', '', '', '', '', 'F', '', ''],
                            ['', '', 'P', 'O', 'S', 'T', 'F', 'I', 'X', '', '', '', 'I', '', ''],
                            ['', '', 'L', '', '', '', '', '', '', '', '', '', 'X', '', ''],
                            ['Q', 'U', 'E', 'U', 'E', '', '', '', '', '', '', '', '', '', ''],
                            ['', '', 'T', '', '', '', '', '', '', '', '', '', '', '', ''],
                            ['', '', 'E', '', '', '', '', '', '', '', '', '', '', '', '']
                        ],
                        words: ['MACHINELEARNING', 'COMPLETE', 'QUEUE', 'INFIX', 'POSTFIX'],
                        clues: {
                            across: [
                                { number: 1, clue: 'AI technique for pattern recognition', word: 'MACHINELEARNING' },
                                { number: 2, clue: 'What is the specific name for the notation where the operator is placed after the operands (e.g., a b +)?', word: 'POSTFIX' },
                                { number: 3, clue: 'Which data structure follows the FIFO (First-In, First-Out) principle?', word: 'QUEUE' }
                            ],
                            down: [
                                { number: 4, clue: 'What is the term for a graph where every node is adjacent to every other node?', word: 'COMPLETE' },
                                { number: 5, clue: 'What is the name for the notation where the operator is placed between the operands (e.g., a + b)? ', word: 'INFIX' }
                            ]
                        }
                    }
                ]
            },
            fundamental: {
                easy: [
                    {
                        grid: [
                            ['T', 'E', 'S', 'L', 'A'],
                            ['', 'N', 'E', '', ''],
                            ['', 'E', 'N', '', ''],
                            ['', 'R', 'S', '', ''],
                            ['', 'G', 'O', '', ''],
                            ['', 'Y', 'R', '', '']
                        ],
                        words: ['TESLA', 'SENSORS', 'ENERGY'],
                        clues: {
                            across: [
                                { number: 1, clue: 'Which technology is used for autonomous vehicle navigation?', word: 'TESLA' }
                            ],
                            down: [
                                { number: 1, clue: 'What system monitors the structural health of bridges?', word: 'SENSORS' },
                                { number: 2, clue: 'What does GE GridOS software optimize?', word: 'ENERGY' }
                            ]
                        }
                    },
                ],
                moderate: [
                    {
                        grid: [
                            ['C', 'L', 'E', 'A', 'N', 'I', 'N', 'G'],
                            ['O', '', '', '', '', '', '', ''],
                            ['M', '', '', '', '', '', '', ''],
                            ['P', '', '', '', '', '', '', ''],
                            ['R', 'E', 'D', 'U', 'C', 'I', 'N', 'G'],
                            ['E', '', '', '', '', '', '', ''],
                            ['S', '', '', '', '', '', '', ''],
                            ['S', '', '', '', '', '', '', ''],
                            ['I', '', '', '', '', '', '', ''],
                            ['O', '', '', '', '', '', '', ''],
                            ['N', '', '', '', '', '', '', '']
                        ],
                        words: ['CLEANING', 'COMPRESSION', 'REDUCING'],
                        clues: {
                            across: [
                                { number: 1, clue: 'Which step in preprocessing handles missing values?', word: 'CLEANING' },
                                { number: 2, clue: 'Which method reduces dataset size while keeping key information?', word: 'REDUCING' }
                            ],
                            down: [
                                { number: 1, clue: 'Which technique reduces dimensionality using PCA?', word: 'COPRESSION' }
                            ]
                        }
                    }
                ],
                hard: [
                    {
                        grid: [
                            ['P', 'R', 'I', 'N', 'C', 'I', 'P', 'L', 'E', 'S', ''],
                            ['', '', '', '', 'O', '', '', '', '', '', ''],
                            ['D', 'E', 'S', 'C', 'R', 'I', 'P', 'T', 'I', 'V', 'E'],
                            ['', '', '', '', 'R', '', '', '', '', '', ''],
                            ['', '', '', '', 'E', '', '', '', '', '', ''],
                            ['', '', '', '', 'L', '', '', '', '', '', ''],
                            ['', '', '', '', 'A', '', '', '', '', '', ''],
                            ['', '', '', '', 'T', '', '', '', '', '', ''],
                            ['', '', '', '', 'I', '', '', '', '', '', ''],
                            ['', '', '', '', 'O', '', '', '', '', '', ''],
                            ['', '', '', '', 'N', '', '', '', '', '', '']
                        ],
                        words: ['PRINCIPLES', 'DESCRIPTIVE', 'CORRELATION'],
                        clues: {
                            across: [
                                { number: 1, clue: 'Basic rules or laws', word: 'PRINCIPLES' },
                                { number: 2, clue: 'The branch of statistics that focuses on summarizing and describing the main features of a dataset.', word: 'DESCRIPTIVE' }
                            ],
                            down: [
                                { number: 1, clue: 'A statistical measure that indicates the strength and direction of the relationship between variables.', word: 'CORRELATION' }
                            ]
                        }
                    }
                ]
            },
            engineering: {
                easy: [
                    {
                        grid: [
                            ['I', 'N', 'F', 'L', 'A', 'T', 'I', 'O', 'N', '', ''],
                            ['R', '', '', '', 'N', '', '', '', '', '', ''],
                            ['R', '', '', 'I', 'N', 'T', 'E', 'R', 'E', 'S', 'T'],
                            ['', '', '', '', 'U', '', '', '', '', '', ''],
                            ['', '', '', '', 'A', '', '', '', '', '', ''],
                            ['', 'D', 'E', 'F', 'L', 'A', 'T', 'I', 'O', 'N', '']
                        ],
                        words: ['INFLATION', 'INTEREST', 'DEFLATION', 'IRR', 'ANNUAL'],
                        clues: {
                            across: [
                                { number: 1, clue: 'What is the term for a general increase in prices and a fall in the purchasing value of money?', word: 'INFLATION' },
                                { number: 2, clue: 'What is the cost of using or borrowing money?', word: 'INTEREST' },
                                { number: 3, clue: 'What is the opposite of inflation, representing a general decrease in prices?', word: 'DEFLATION' },
                            ],
                            down: [
                                { number: 4, clue: 'Which project evaluation method calculates the interest rate where a project costs and benefits are equal?', word: 'IRR' },
                                { number: 5, clue: 'What does the "A" in AW analysis represent?', word: 'ANNUAL' },
                            ]
                        }
                    }
                ],
                moderate: [
                    {
                        grid: [
                            ['C', '', '', '', '', '', '', '', '', '', '', '', '',],
                            ['O', '', 'B', '', '', '', '', '', '', '', '', '', '',],
                            ['M', 'A', 'R', 'R', '', '', '', '', '', '', '', '', '',],
                            ['P', '', 'E', '', '', '', '', '', '', '', '', '', '',],
                            ['O', '', 'A', '', '', '', '', '', '', '', '', '', '',],
                            ['U', '', 'K', '', '', '', '', '', '', '', '', '', '',],
                            ['N', '', 'E', 'Q', 'U', 'I', 'V', 'A', 'L', 'E', 'N', 'C', 'E',],
                            ['D', '', 'V', '', '', '', '', '', '', '', '', '', '',],
                            ['', '', 'E', '', '', '', '', '', '', '', '', '', '',],
                            ['', 'U', 'N', 'I', 'F', 'O', 'R', 'M', '', '', '', '', '',]
                        ],
                        words: ['MARR', 'EQUIVALENCE', 'UNIFORM', 'COMPOUND', 'BREKEVEN'],
                        clues: {
                            across: [
                                { number: 1, clue: 'For a project to be financially acceptable, its Internal Rate of Return (IRR) must be greater than what benchmark rate?', word: 'MARR' },
                                { number: 2, clue: 'What economic principle allows us to compare different cash flows at various points in time by converting them to a common time basis?', word: 'EQUIVALENCE' },
                                { number: 3, clue: 'What is the name for a series of equal, periodic cash flows?', word: 'UNIFORM' }
                            ],
                            down: [
                                { number: 4, clue: 'What type of interest is calculated on the principal amount plus any accumulated interest from previous periods?', word: 'COMPOUND' },
                                { number: 5, clue: 'Which type of analysis determines the point at which a project total revenues equal its total costs?', word: 'BREAKEVEN' },
                            ]
                        }
                    }
                ],
                hard: [
                    {
                        grid: [
                            ['', '', '', '', '', '', '', 'P', '', '', ''],
                            ['', 'I', 'N', 'D', 'U', 'S', 'T', 'R', 'I', 'A', 'L'],
                            ['', '', '', 'E', '', '', '', 'O', '', '', ''],
                            ['', '', '', 'C', '', '', '', 'J', '', '', ''],
                            ['', '', '', 'I', '', '', '', 'E', '', '', ''],
                            ['', '', '', 'S', '', '', '', 'C', '', '', ''],
                            ['', '', '', 'I', '', '', '', 'T', '', '', ''],
                            ['', '', '', 'O', '', '', '', '', '', '', ''],
                            ['Q', 'U', 'A', 'N', 'T', 'I', 'F', 'I', 'E', 'D', ''],
                            ['', '', '', 'T', '', '', '', '', '', '', ''],
                            ['', '', '', 'R', '', '', '', '', '', '', ''],
                            ['', '', '', 'E', '', '', '', '', '', '', ''],
                            ['', '', '', 'E', '', '', '', '', '', '', '']
                        ],
                        words: ['INDUSTRIAL', 'QUANTIFIED', 'DECISIONTREE', 'PROJECT'],
                        clues: {
                            across: [
                                { number: 1, clue: 'Related to manufacturing', word: 'INDUSTRIAL' },
                                { number: 2, clue: 'What must be done to all future outcomes in an analysis to ensure a valid comparison between alternatives?', word: 'QUANTIFIED' }
                            ],
                            down: [
                                { number: 3, clue: 'What graphical tool helps in mapping out decisions and their potential consequences, often used in risk analysis?', word: 'DECISIONTREE' },
                                { number: 4, clue: 'The Annual Worth (AW) of an investment is its equivalent uniform annual amount over what period?', word: 'PROJECT' }
                            ]
                        }
                    }
                ]
            },
            management: {
                easy: [
                    {
                        grid: [
                            ['M', 'A', 'C', 'R', 'O', 'E', 'C', 'O', 'N', 'O', 'M', 'I', 'C'],
                            ['O', '', '', 'B', '', '', '', '', '', '', '', 'N', ''],
                            ['N', '', '', 'I', '', '', '', '', '', '', '', 'F', ''],
                            ['O', '', '', '', '', '', '', '', '', '', '', 'L', ''],
                            ['P', 'L', 'A', 'N', 'N', 'I', 'N', 'G', '', '', '', 'A', ''],
                            ['O', '', '', '', '', '', '', '', '', '', '', 'T', ''],
                            ['L', '', '', '', '', '', '', '', '', '', '', 'I', ''],
                            ['Y', '', '', '', '', '', '', '', '', '', '', 'O', ''],
                            ['', '', '', '', '', '', '', '', '', '', '', 'N', '']
                        ],
                        words: ['MACROECONOMIC', 'PLANNING', 'RBI', 'MONOPOLY', 'INFLATION'],
                        clues: {
                            across: [
                                { number: 1, clue: 'What branch of economics studies the behavior of the entire economy as a whole? ', word: 'MACROECONOMIC' },
                                { number: 2, clue: 'Which management function involves setting objectives and developing action plans?', word: 'PLANNING' }
                            ],
                            down: [
                                { number: 3, clue: 'What is the central bank of India? ', word: 'RBI' },
                                { number: 4, clue: 'What market structure is characterized by a single company representing the whole industry? ', word: 'MONOPOLY' },
                                { number: 5, clue: 'What is a sustained rise in the general price level in an economy called?', word: 'INFLATION' }
                            ]
                        }
                    }
                ],
                moderate: [
                    {
                        grid: [
                            ['E', 'F', 'F', 'E', 'C', 'T', 'I', 'V', 'E', 'N', 'E', 'S', 'S'],
                            ['', '', '', '', '', '', 'N', '', '', '', '', '', ''],
                            ['', '', '', '', '', '', 'D', '', '', '', '', '', ''],
                            ['', '', '', 'C', 'A', 'P', 'I', 'T', 'A', '', '', '', ''],
                            ['', '', '', '', '', '', 'F', '', '', '', '', '', ''],
                            ['', '', '', '', '', '', 'F', '', '', '', '', '', ''],
                            ['', '', '', 'R', 'E', 'C', 'E', 'S', 'S', 'I', 'O', 'N', ''],
                            ['', '', '', '', '', '', 'R', '', '', '', '', '', ''],
                            ['', '', '', '', '', '', 'E', '', '', '', '', '', ''],
                            ['', '', '', '', '', '', 'N', '', '', '', '', '', ''],
                            ['', '', '', '', '', '', 'C', '', '', '', '', '', ''],
                            ['', '', '', '', '', '', 'E', '', '', '', '', '', '']
                        ],
                        words: ['EFFECTIVENESS', 'CAPITA', 'RECESSION', 'INDIFFERENCE',],
                        clues: {
                            across: [
                                { number: 1, clue: 'Achieving goals on time is a measure of a managers.', word: 'EFFECTIVENESS' },
                                { number: 2, clue: ' What is the average income per person in a country, often used to indicate  the standard of living?', word: 'CAPITA' },
                                { number: 3, clue: 'A period of economic decline and reduced demand in the business cycle is known as a ', word: 'RECESSION' }
                            ],
                            down: [
                                { number: 4, clue: 'What is the graphical representation showing combinations of two goods that provide the same level of satisfaction to a consumer?', word: 'INDIFFERENCE' }
                            ]
                        }
                    }
                ],
                hard: [
                    {
                        grid: [
                            ['D', 'I', 'S', 'I', 'N', 'V', 'E', 'S', 'T', 'M', 'E', 'N', 'T'],
                            ['', '', 'T', '', '', '', '', '', '', 'A', '', '', ''],
                            ['', 'C', 'A', 'P', 'I', 'T', 'A', 'L', '', 'R', '', '', ''],
                            ['', '', 'G', '', '', '', '', '', '', 'G', '', '', ''],
                            ['', '', 'F', 'A', 'Y', 'O', 'L', '', '', 'I', '', '', ''],
                            ['', '', 'L', '', '', '', '', '', '', 'N', '', '', ''],
                            ['', '', 'A', '', '', '', '', '', '', 'A', '', '', ''],
                            ['', '', 'T', '', '', '', '', '', '', 'L', '', '', ''],
                            ['', '', 'I', '', '', '', '', '', '', 'I', '', '', ''],
                            ['', '', 'O', '', '', '', '', '', '', 'S', '', '', ''],
                            ['', '', 'N', '', '', '', '', '', '', 'M', '', '', '']
                        ],
                        words: ['DISINVESTMENT', 'CAPITAL', 'FAYOL', 'STAGFLATION', 'MARGINALISM'],
                        clues: {
                            across: [
                                { number: 1, clue: 'What is the term for selling government shares in Public Sector Units (PSUs) to raise funds?', word: 'DISINVESTENT' },
                                { number: 2, clue: 'What are the man-made resources, such as machinery and factories, used in the production of other goods and services called?', word: 'CAPITAL' },
                                { number: 3, clue: 'Which French theorist is credited with identifying the five classic functions of management, including planning and organizing?', word: 'FAYOL' }
                            ],
                            down: [
                                { number: 4, clue: 'What is the economic condition that combines high inflation with high unemployment and stagnant demand? ', word: 'STAGFLATION' },
                                { number: 5, clue: 'The microeconomic concept that important decisions are based on the change resulting from an additional unit is the principle of', word: 'MARGINALISM' }
                            ]
                        }
                    }
                ]
            },
            lifeskills: {
                easy: [
                    {
                        grid: [
                            ['A', 'G', 'G', 'R', 'E', 'S', 'S', 'I', 'O', 'N'],
                            ['', '', '', '', 'M', '', '', '', '', ''],
                            ['', '', '', '', 'P', '', 'C', '', '', ''],
                            ['', '', '', '', 'A', '', 'R', '', '', ''],
                            ['', '', '', 'S', 'T', 'R', 'E', 'S', 'S', ''],
                            ['', '', '', '', 'H', '', 'A', '', '', ''],
                            ['', '', '', '', 'Y', '', 'T', '', '', ''],
                            ['', '', '', '', '', '', 'I', '', '', ''],
                            ['', '', '', '', '', '', 'V', '', '', ''],
                            ['', '', '', '', '', '', 'E', '', '', '']
                        ],
                        words: ['AGRESSION', 'STRESS', 'EMPATHY', 'CREATIVE'],
                        clues: {
                            across: [
                                { number: 1, clue: 'What is the term for actions intended to hurt or belittle others? ', word: 'AGRESSION' },
                                { number: 3, clue: 'Managing emotional pressure with healthy strategies is known as coping with  ', word: 'STRESS' }
                            ],
                            down: [
                                { number: 2, clue: 'What skill involves understanding and respecting others feelings and perspectives?', word: 'EMPATHY' },
                                { number: 4, clue: 'What kind of thinking involves generating innovative ideas and alternative solutions? ', word: 'CREATIVE' }
                            ]
                        }
                    }
                ],
                moderate: [
                    {
                        grid: [
                            ['I', 'N', 'T', 'R', 'O', 'S', 'P', 'E', 'C', 'T', 'I', 'O', 'N'],
                            ['', '', '', 'E', '', '', '', '', '', '', '', '', ''],
                            ['', '', '', 'S', 'I', 'T', 'U', 'A', 'T', 'I', 'O', 'N', ''],
                            ['', '', '', 'I', '', '', '', 'N', '', '', '', '', ''],
                            ['', '', '', 'L', '', '', '', 'A', '', '', '', '', ''],
                            ['', '', '', 'I', '', '', '', 'L', '', '', '', '', ''],
                            ['', '', '', 'E', '', '', '', 'Y', '', '', '', '', ''],
                            ['', '', '', 'N', '', '', '', 'T', '', '', '', '', ''],
                            ['', '', '', 'C', '', '', '', 'I', '', '', '', '', ''],
                            ['', '', '', 'E', '', '', '', 'C', '', '', '', '', ''],
                            ['', '', '', '', '', '', '', 'A', '', '', '', '', ''],
                            ['', '', '', '', '', '', '', 'L', '', '', '', '', '']
                        ],
                        words: ['INTROSPECTION', 'SITUATION', 'RESILIENCE', 'ANALYTICAL'],
                        clues: {
                            across: [
                                { number: 1, clue: 'What is the process of looking inward to examine ones own thoughts and feelings called?', word: 'INTROSPECTION' },
                                { number: 3, clue: 'What does the "S" in the SODAS decision-making strategy stand for?', word: 'SITUATION' }
                            ],
                            down: [
                                { number: 2, clue: 'What is the ability to recover quickly from setbacks and challenges known as?', word: 'RESILIENCE' },
                                { number: 4, clue: 'The thinking skill of breaking down information to understand its structure is', word: 'ANALYTICAL' }
                            ]
                        }
                    }
                ],
                hard: [
                    {
                        grid: [
                            ['F', 'O', 'R', 'G', 'I', 'V', 'E', 'N', 'E', 'S', 'S', '',],
                            ['', '', '', '', 'D', '', '', '', '', '', '', '',],
                            ['', '', '', '', 'E', '', '', '', '', '', '', '',],
                            ['', '', '', '', 'A', 'D', 'A', 'P', 'T', 'I', 'V', 'E',],
                            ['', '', '', '', 'T', '', '', 'H', '', '', '', '',],
                            ['', '', '', '', 'I', '', '', 'I', '', '', '', '',],
                            ['', '', '', '', 'O', '', '', 'S', '', '', '', '',],
                            ['', '', '', '', 'N', '', '', 'H', '', '', '', '',],
                            ['', '', '', '', '', '', '', 'I', '', '', '', '',],
                            ['', '', '', '', '', '', '', 'N', '', '', '', '',],
                            ['', '', '', '', '', '', '', 'G', '', '', '', '',]
                        ],
                        words: ['FORGIVENESS', 'ADAPTIVE', 'IDEATION', 'PHISHING'],
                        clues: {
                            across: [
                                { number: 1, clue: 'According to the notes, Nelson Mandela reflections during imprisonment became a guide for resilience and', word: 'FORGIVENESS' },
                                { number: 3, clue: 'The WHO defines life skills as abilities that promote mental well-being and which behavior', word: 'ADAPTIVE' }
                            ],
                            down: [
                                { number: 2, clue: 'What is the term for thoughts of self-harm or suicide?', word: 'IDEATION' },
                                { number: 4, clue: 'Cyber scams that use fake job offers or malicious links are a form of', word: 'PHISHING' }
                            ]
                        }
                    }
                ]
            },
            environmental: {
                easy: [
                    {
                        grid: [
                            ['', '', 'F', '', '', '', '', '', ''],
                            ['P', 'R', 'O', 'D', 'U', 'C', 'E', 'R', ''],
                            ['', '', 'O', '', '', '', '', 'E', ''],
                            ['', '', 'D', '', '', '', '', 'C', ''],
                            ['', '', 'C', '', '', '', '', 'Y', ''],
                            ['', '', 'H', '', '', '', '', 'C', ''],
                            ['', '', 'A', '', '', '', '', 'L', ''],
                            ['', '', 'I', '', '', '', '', 'I', ''],
                            ['', '', 'N', 'O', 'I', 'S', 'E', 'N', ''],
                            ['', '', '', '', '', '', '', 'G', '']
                        ],
                        words: ['PRODUCER', 'NOISE', 'FOODCHAIN', 'RECYCLING'],
                        clues: {
                            across: [
                                { number: 1, clue: ' What are organisms like plants that produce their own food in an ecosystem called?', word: 'PRODUCER' },
                                { number: 3, clue: ' Unwanted or disturbing sound is considered what type of pollution? ', word: 'NOISE' }
                            ],
                            down: [
                                { number: 2, clue: ' What is the term for a series of organisms each dependent on the next as a source of food? ', word: 'FOODCHAIN' },
                                { number: 4, clue: 'solid waste management', word: 'RECYCLING' }
                            ]
                        }
                    }
                ],
                moderate: [
                    {
                        grid: [
                            ['', '', '', '', '', 'H', '', '', ''],
                            ['', '', '', '', '', 'A', '', '', ''],
                            ['', '', '', '', '', 'R', '', '', ''],
                            ['', '', '', '', '', 'V', '', '', ''],
                            ['', '', '', '', '', 'E', '', '', ''],
                            ['S', 'U', 'C', 'C', 'E', 'S', 'I', 'O', 'N'],
                            ['', '', '', '', 'N', 'T', '', '', ''],
                            ['', '', '', '', 'D', 'I', '', '', ''],
                            ['', '', '', '', 'E', 'N', '', '', ''],
                            ['', '', '', '', 'M', 'G', '', '', ''],
                            ['', '', '', '', 'I', '', '', '', ''],
                            ['', '', '', '', 'C', '', '', '', '']
                        ],
                        words: ['SUCCESION', 'HARVESTING', 'ENDEMIC'],
                        clues: {
                            across: [
                                { number: 1, clue: 'What is the gradual process by which ecosystems change and develop over time called', word: 'SUCCESION' },
                            ],
                            down: [
                                { number: 1, clue: ' What is the term for the process of collecting and storing rainwater for reuse?', word: 'HARVESTING' },
                                { number: 2, clue: '  What are species that are found only in a particular geographical region and nowhere else in the world called?', word: 'ENDEMIC' },
                            ]
                        }
                    }
                ],
                hard: [
                    {
                        grid: [
                            ['S', 'U', 'S', 'T', 'A', 'I', 'N', 'A', 'B', 'I', 'L', 'I', 'T', 'Y'],
                            ['', '', 'O', '', '', '', '', '', 'I', '', '', '', '', ''],
                            ['', '', 'L', '', '', '', '', '', 'O', 'Z', 'O', 'N', 'E', ''],
                            ['', '', 'A', '', '', '', '', '', 'D', '', '', '', '', ''],
                            ['', '', 'R', '', '', '', '', '', 'I', '', '', '', '', ''],
                            ['', '', '', '', '', '', '', '', 'V', '', '', '', '', ''],
                            ['', '', '', '', '', 'W', 'A', 'T', 'E', 'R', 'S', 'H', 'E', 'D'],
                            ['', '', '', '', '', '', '', '', 'R', '', '', '', '', ''],
                            ['', '', '', '', '', '', '', '', 'S', '', '', '', '', ''],
                            ['', '', '', '', '', '', '', '', 'I', '', '', '', '', ''],
                            ['', '', '', '', '', '', '', '', 'T', '', '', '', '', ''],
                            ['', '', '', '', '', '', '', '', 'Y', '', '', '', '', '']
                        ],
                        words: ['SUSTAINABILITY', 'OZONE', 'WATERSHED', 'SOLAR', 'BIODIVERSITY'],
                        clues: {
                            across: [
                                { number: 1, clue: 'Ability to maintain resources', word: 'SUSTAINABILITY' },
                                { number: 3, clue: ' The atmospheric layer that is depleting due to pollution', word: 'OZONE' },
                                { number: 4, clue: 'An area of land where all the water that falls in it and drains off of it goes to a common outlet, crucial for water management', word: 'WATERSHED' }
                            ],
                            down: [
                                { number: 2, clue: ' The primary energy source for our planet, which can be harnessed to heat water and generate electricity', word: 'SOLAR' },
                                { number: 5, clue: 'A biological community of interacting organisms and their physical environment.', word: 'BIODIVERSITY' }
                            ]
                        }
                    }
                ]
            }
        };

        return puzzleDatabase[subject][difficulty] || puzzleDatabase.datascience.easy;
    }

    // Render crossword grid
    renderCrossword() {
        const grid = document.getElementById('crosswordGrid');
        grid.innerHTML = '';

        const gridData = this.gameData.grid;
        const rows = gridData.length;
        const cols = gridData[0].length;

        grid.style.gridTemplateColumns = `repeat(${cols}, 1fr)`;

        let cellNumber = 1;

        for (let i = 0; i < rows; i++) {
            for (let j = 0; j < cols; j++) {
                const cell = document.createElement('div');
                cell.className = 'crossword-cell';
                cell.dataset.row = i;
                cell.dataset.col = j;

                if (gridData[i][j] === '') {
                    cell.classList.add('black');
                } else {
                    const input = document.createElement('input');
                    input.type = 'text';
                    input.maxLength = 1;
                    input.dataset.row = i;
                    input.dataset.col = j;
                    input.dataset.correct = gridData[i][j];

                    // Add cell number if it's the start of a word
                    if (this.isWordStart(i, j, gridData)) {
                        const number = document.createElement('span');
                        number.className = 'cell-number';
                        number.textContent = cellNumber++;
                        cell.appendChild(number);
                    }

                    cell.appendChild(input);

                    // Add event listeners for input
                    input.addEventListener('input', (e) => this.handleInput(e));
                    input.addEventListener('keydown', (e) => this.handleKeydown(e));
                    input.addEventListener('focus', () => this.selectCell(i, j));
                }

                grid.appendChild(cell);
            }
        }
    }

    // Check if cell is the start of a word
    isWordStart(row, col, grid) {
        const char = grid[row][col];
        if (char === '') return false;

        // Check if it's the start of an across word
        const isAcrossStart = col === 0 || grid[row][col - 1] === '';

        // Check if it's the start of a down word
        const isDownStart = row === 0 || grid[row - 1][col] === '';

        return isAcrossStart || isDownStart;
    }

    // Handle input in crossword cells
    handleInput(e) {
        const input = e.target;
        const value = input.value.toUpperCase();
        input.value = value;
        const row = parseInt(input.dataset.row);
        const col = parseInt(input.dataset.col);

        if (value) {
            this.focusNext(row, col);
        }
    }

    // Handle keyboard navigation
    handleKeydown(e) {
        const input = e.target;
        const row = parseInt(input.dataset.row);
        const col = parseInt(input.dataset.col);

        switch (e.key) {
            case 'ArrowLeft':
                e.preventDefault();
                this.currentDirection = 'across';
                this.focusPrev(row, col, 'across');
                break;
            case 'ArrowRight':
                e.preventDefault();
                this.currentDirection = 'across';
                this.focusNext(row, col, 'across');
                break;
            case 'ArrowUp':
                e.preventDefault();
                this.currentDirection = 'down';
                this.focusPrev(row, col, 'down');
                break;
            case 'ArrowDown':
                e.preventDefault();
                this.currentDirection = 'down';
                this.focusNext(row, col, 'down');
                break;
            case 'Backspace':
                if (input.value === '') {
                    e.preventDefault();
                    this.focusPrev(row, col);
                }
                break;
        }
    }

    // Focus a specific cell
    focusCell(row, col) {
        const cell = document.querySelector(`[data-row="${row}"][data-col="${col}"] input`);
        if (cell) {
            cell.focus();
        }
    }

    // Helpers for navigation
    getInputAt(row, col) {
        return document.querySelector(`[data-row="${row}"][data-col="${col}"] input`);
    }

    isValidCell(row, col) {
        const cell = document.querySelector(`[data-row="${row}"][data-col="${col}"]`);
        return !!(cell && !cell.classList.contains('black'));
    }

    focusNext(row, col, direction = this.currentDirection) {
        const step = direction === 'down' ? [1, 0] : [0, 1];
        let r = row + step[0];
        let c = col + step[1];
        for (let i = 0; i < 200; i++) {
            if (!this.isValidCell(r, c)) {
                r += step[0];
                c += step[1];
                continue;
            }
            const next = this.getInputAt(r, c);
            if (next) {
                next.focus();
                return;
            }
            r += step[0];
            c += step[1];
        }
    }

    focusPrev(row, col, direction = this.currentDirection) {
        const step = direction === 'down' ? [-1, 0] : [0, -1];
        let r = row + step[0];
        let c = col + step[1];
        for (let i = 0; i < 200; i++) {
            if (!this.isValidCell(r, c)) {
                r += step[0];
                c += step[1];
                continue;
            }
            const prev = this.getInputAt(r, c);
            if (prev) {
                prev.focus();
                return;
            }
            r += step[0];
            c += step[1];
        }
    }

    // Select a cell (highlight it)
    selectCell(row, col) {
        document.querySelectorAll('.crossword-cell').forEach(cell => {
            cell.classList.remove('selected');
        });

        const cell = document.querySelector(`[data-row="${row}"][data-col="${col}"]`);
        if (cell) {
            cell.classList.add('selected');
        }
    }

    // Render clues
    renderClues() {
        const acrossClues = document.getElementById('acrossClues');
        const downClues = document.getElementById('downClues');

        acrossClues.innerHTML = '';
        downClues.innerHTML = '';

        this.gameData.clues.across.forEach(clue => {
            const clueItem = document.createElement('div');
            clueItem.className = 'clue-item';
            clueItem.innerHTML = `<span class="clue-number">${clue.number}.</span>${clue.clue}`;
            clueItem.addEventListener('click', () => this.selectClue(clue, 'across'));
            acrossClues.appendChild(clueItem);
        });

        this.gameData.clues.down.forEach(clue => {
            const clueItem = document.createElement('div');
            clueItem.className = 'clue-item';
            clueItem.innerHTML = `<span class="clue-number">${clue.number}.</span>${clue.clue}`;
            clueItem.addEventListener('click', () => this.selectClue(clue, 'down'));
            downClues.appendChild(clueItem);
        });
    }

    // Select a clue
    selectClue(clue, direction) {
        // Remove previous selections
        document.querySelectorAll('.clue-item').forEach(item => {
            item.classList.remove('selected');
        });

        // Select current clue
        event.target.closest('.clue-item').classList.add('selected');

        // Find and focus the first cell of this word
        this.focusWordStart(clue.number, direction);
    }

    // Focus the start of a word
    focusWordStart(number, direction) {
        // This is a simplified version - in a real implementation,
        // you'd have a mapping of clue numbers to grid positions
        const firstInput = document.querySelector('.crossword-cell input');
        if (firstInput) {
            firstInput.focus();
        }
    }

    // Switch clue tabs
    switchClueTab(btn) {
        document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
        document.querySelectorAll('.clues-list').forEach(list => list.classList.remove('active'));

        btn.classList.add('active');
        const tab = btn.dataset.tab;
        document.getElementById(tab + 'Clues').classList.add('active');
    }

    // Timer functionality
    startTimer() {
        this.startTime = Date.now();
        this.timer = setInterval(() => {
            if (!this.isPaused) {
                this.updateTimer();
            }
        }, 1000);
    }

    updateTimer() {
        const elapsed = Math.floor((Date.now() - this.startTime) / 1000);
        const minutes = Math.floor(elapsed / 60);
        const seconds = elapsed % 60;
        document.getElementById('timer').textContent =
            `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
    }

    // Game controls
    pauseGame() {
        this.isPaused = true;
        document.getElementById('pauseModal').classList.add('active');
    }

    resumeGame() {
        this.isPaused = false;
        document.getElementById('pauseModal').classList.remove('active');
    }

    quitGame() {
        clearInterval(this.timer);
        this.showScreen('start');
        document.getElementById('pauseModal').classList.remove('active');
    }

    // toggleSound removed with sound button

    // Check answers
    checkAnswers() {
        // Show confirmation popup
        this.showConfirmationPopup();
    }

    // Show confirmation popup
    showConfirmationPopup() {
        const confirmationModal = document.getElementById('confirmationModal');
        confirmationModal.classList.add('active');
    }

    // Handle confirmation - proceed with checking answers
    confirmCheckAnswers() {
        const inputs = document.querySelectorAll('.crossword-cell input');
        let correctCount = 0;
        let totalCount = 0;

        inputs.forEach(input => {
            const correct = (input.dataset.correct || '').toUpperCase();
            const userAnswer = (input.value || '').toUpperCase();

            if (correct) {
                totalCount++;

                // reset previous state
                input.parentElement.classList.remove('correct', 'incorrect');

                if (userAnswer === correct) {
                    input.parentElement.classList.add('correct');
                    correctCount++;
                } else {
                    input.parentElement.classList.add('incorrect');
                }
            }
        });

        let score = 0;
        if (totalCount > 0) {
            score = Math.round((correctCount / totalCount) * 100);
        }

        // Hide confirmation modal
        document.getElementById('confirmationModal').classList.remove('active');

        // Show score screen after a brief delay
        setTimeout(() => {
            this.endGame(score);
        }, 800);
    }

    // Cancel checking answers
    cancelCheckAnswers() {
        document.getElementById('confirmationModal').classList.remove('active');
    }

    // Show hint
    showHint() {
        const hintBtn = document.getElementById('hintBtn');
        // enforce limit
        if (this.hintCount >= this.hintLimit) {
            if (hintBtn) hintBtn.disabled = true;
            return;
        }

        const inputs = document.querySelectorAll('.crossword-cell input');
        const unfilledInputs = Array.from(inputs).filter(input =>
            input.value === '' && input.dataset.correct
        );

        if (unfilledInputs.length > 0) {
            const randomInput = unfilledInputs[Math.floor(Math.random() * unfilledInputs.length)];
            randomInput.value = randomInput.dataset.correct;
            randomInput.parentElement.classList.add('correct');

            // count this hint usage only when a cell was successfully filled
            this.hintCount += 1;
            const remaining = Math.max(this.hintLimit - this.hintCount, 0);
            if (hintBtn) {
                hintBtn.innerHTML = `<i class="fas fa-lightbulb"></i> Hint (${remaining} left)`;
                if (this.hintCount >= this.hintLimit) {
                    hintBtn.disabled = true;
                }
            }
        }
    }

    // End game
    endGame(score) {
        clearInterval(this.timer);
        const currentTime = document.getElementById('timer').textContent;
        this.lastResult = {
            score,
            time: currentTime,
            subject: this.selectedSubject,
            difficulty: this.selectedDifficulty,
            name: this.playerName
        };
        this.saveScore(score);
        this.showScreen('score');
    }

    // Update game title
    updateGameTitle() {
        const subjectNames = {
            datascience: 'Data Science',
            fundamental: 'Fundamental Data Science',
            engineering: 'Engineering Economy',
            management: 'Industrial Management',
            lifeskills: 'Applied Life Skills',
            environmental: 'Environmental Science'
        };

        const difficultyNames = {
            easy: 'Easy',
            moderate: 'Moderate',
            hard: 'Hard'
        };

        document.getElementById('gameTitle').textContent =
            `${subjectNames[this.selectedSubject]} - ${difficultyNames[this.selectedDifficulty]}`;
    }

    // Show score screen
    showScore() {
        // Always show the current attempt's result (do not rely on leaderboard ranking)
        const subjectNames = {
            datascience: 'Data Science',
            fundamental: 'Fundamental Data Science',
            engineering: 'Engineering Economy',
            management: 'Industrial Management',
            lifeskills: 'Applied Life Skills',
            environmental: 'Environmental Science'
        };

        const difficultyNames = {
            easy: 'Easy',
            moderate: 'Moderate',
            hard: 'Hard'
        };

        document.getElementById('finalScore').textContent = this.lastResult.score;
        document.getElementById('playerNameDisplay').textContent = this.lastResult.name || this.playerName;
        document.getElementById('timeTaken').textContent = this.lastResult.time;
        document.getElementById('subjectDisplay').textContent = subjectNames[this.lastResult.subject] || '';
        document.getElementById('difficultyDisplay').textContent = difficultyNames[this.lastResult.difficulty] || '';
    }

    // Leaderboard management
    saveScore(score) {
        const leaderboard = this.getLeaderboard();
        const newEntry = {
            name: this.playerName,
            score: score,
            subject: this.selectedSubject,
            difficulty: this.selectedDifficulty,
            time: document.getElementById('timer').textContent,
            date: new Date().toISOString()
        };

        leaderboard.push(newEntry);
        leaderboard.sort((a, b) => b.score - a.score);

        // Keep top 15 scores if score is 50 or above, otherwise keep top 10
        const limit = score >= 50 ? 15 : 10;
        const topScores = leaderboard.slice(0, limit);
        localStorage.setItem('crosswordLeaderboard', JSON.stringify(topScores));
    }

    getLeaderboard() {
        const saved = localStorage.getItem('crosswordLeaderboard');
        return saved ? JSON.parse(saved) : [];
    }

    loadLeaderboard() {
        // This is called during initialization
        this.leaderboard = this.getLeaderboard();
    }

    showLeaderboard() {
        const leaderboard = this.getLeaderboard();
        const leaderboardList = document.getElementById('leaderboardList');

        if (leaderboard.length === 0) {
            leaderboardList.innerHTML = '<p>No scores yet. Be the first to play!</p>';
        } else {
            const subjectNames = {
                datascience: 'Data Science',
                fundamental: 'Fundamental Data Science',
                engineering: 'Engineering Economy',
                management: 'Industrial Management',
                lifeskills: 'Applied Life Skills',
                environmental: 'Environmental Science'
            };

            const difficultyNames = {
                easy: 'Easy',
                moderate: 'Moderate',
                hard: 'Hard'
            };

            leaderboardList.innerHTML = leaderboard.map((entry, index) => `
                <div class="leaderboard-item">
                    <div class="leaderboard-rank">#${index + 1}</div>
                    <div class="leaderboard-details">
                        <div class="leaderboard-name">${entry.name}</div>
                        <div class="leaderboard-subject">${subjectNames[entry.subject] || entry.subject}</div>
                        <div class="leaderboard-difficulty">${difficultyNames[entry.difficulty] || entry.difficulty}</div>
                        <div class="leaderboard-score">${entry.score}/100</div>
                    </div>
                </div>
            `).join('');
        }

        document.getElementById('leaderboardModal').classList.add('active');
    }

    hideLeaderboard() {
        document.getElementById('leaderboardModal').classList.remove('active');
    }

    // Play again
    playAgain() {
        this.showScreen('subject');
    }

    // Handle keyboard events
    handleKeyboard(e) {
        if (this.currentScreen === 'game' && !this.isPaused) {
            // Additional keyboard shortcuts can be added here
        }
    }
}

// Initialize the game when the page loads
document.addEventListener('DOMContentLoaded', () => {
    new CrosswordGame();
}); 