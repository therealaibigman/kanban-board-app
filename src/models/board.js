const fs = require('fs-extra');
const path = require('path');
const { v4: uuidv4 } = require('uuid');

class KanbanBoard {
    constructor() {
        this.dataFile = path.join(process.env.HOME, '.openclaw', 'kanban-board.json');
        this.heartbeatFile = path.join(process.env.HOME, '.openclaw', 'workspace', 'HEARTBEAT.md');
        this.columns = {
            backlog: [],
            todo: [],
            'in-progress': [],
            done: []
        };
        this.loadBoard();
    }

    // Singleton pattern
    static instance = null;
    static getInstance() {
        if (!KanbanBoard.instance) {
            KanbanBoard.instance = new KanbanBoard();
        }
        return KanbanBoard.instance;
    }

    loadBoard() {
        try {
            // Initialize with an empty board if no existing data
            if (!fs.existsSync(this.dataFile)) {
                this.saveBoard();
            } else {
                // Read existing board data
                this.columns = fs.readJsonSync(this.dataFile);
            }
            
            // Load tasks from Heartbeat if no tasks exist
            if (Object.values(this.columns).every(column => column.length === 0)) {
                this.loadHeartbeatTasks();
            }
        } catch (error) {
            console.error('Failed to load Kanban board:', error);
            // Fallback to default empty board
            this.columns = {
                backlog: [],
                todo: [],
                'in-progress': [],
                done: []
            };
            this.saveBoard();
        }
    }

    saveBoard() {
        try {
            fs.ensureFileSync(this.dataFile);
            fs.writeJsonSync(this.dataFile, this.columns, { spaces: 2 });
        } catch (error) {
            console.error('Failed to save Kanban board:', error);
        }
    }

    loadHeartbeatTasks() {
        try {
            if (fs.existsSync(this.heartbeatFile)) {
                const heartbeatContent = fs.readFileSync(this.heartbeatFile, 'utf8');
                const taskSections = [
                    { section: 'Daily Checks', priority: 'medium' },
                    { section: 'Technical Maintenance', priority: 'high' },
                    { section: 'Community Engagement', priority: 'medium' }
                ];

                taskSections.forEach(({ section, priority }) => {
                    // Extract tasks from the section
                    const sectionRegex = new RegExp(`## ${section}([^#]*)`, 's');
                    const match = heartbeatContent.match(sectionRegex);
                    
                    if (match) {
                        const tasksText = match[1];
                        const taskLines = tasksText.split('\n')
                            .filter(line => line.trim().startsWith('- [ ]'))
                            .map(line => line.replace('- [ ]', '').trim());
                        
                        // Add tasks to todo column
                        taskLines.forEach(taskText => {
                            const existingTask = this.findTaskByTitle(taskText);
                            if (!existingTask) {
                                this.addCard({
                                    title: taskText,
                                    description: `Heartbeat task from ${section} section`,
                                    priority: priority,
                                    tags: ['heartbeat', section.toLowerCase().replace(/\s/g, '-')]
                                });
                            }
                        });
                    }
                });

                this.saveBoard();
            }
        } catch (error) {
            console.error('Failed to load Heartbeat tasks:', error);
        }
    }

    findTaskByTitle(title) {
        for (const column in this.columns) {
            const task = this.columns[column].find(card => card.title.trim() === title.trim());
            if (task) return task;
        }
        return null;
    }

    addCard(options) {
        const card = {
            id: uuidv4(),
            title: options.title,
            description: options.description || '',
            priority: options.priority || 'medium',
            tags: options.tags || [],
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
            dueDate: options.dueDate || null,
            column: 'todo'
        };

        // Always add to todo column
        this.columns.todo.push(card);
        this.saveBoard();
        return card;
    }

    updateCard(cardId, updates) {
        // Search through all columns
        for (const columnName in this.columns) {
            const column = this.columns[columnName];
            const cardIndex = column.findIndex(card => card.id === cardId);
            
            if (cardIndex !== -1) {
                const card = column[cardIndex];
                const updatedCard = {
                    ...card,
                    ...updates,
                    updatedAt: new Date().toISOString()
                };
                column[cardIndex] = updatedCard;
                this.saveBoard();
                return updatedCard;
            }
        }

        throw new Error(`Card ${cardId} not found`);
    }

    moveCard(cardId, fromColumn, toColumn) {
        // Find the card in the source column
        const sourceColumnCards = this.columns[fromColumn];
        const cardIndex = sourceColumnCards.findIndex(card => card.id === cardId);
        
        if (cardIndex === -1) {
            throw new Error(`Card ${cardId} not found in ${fromColumn} column`);
        }

        // Remove card from source column
        const [card] = sourceColumnCards.splice(cardIndex, 1);
        
        // Update card's column
        card.column = toColumn;
        card.updatedAt = new Date().toISOString();

        // Add to destination column
        this.columns[toColumn].push(card);
        this.saveBoard();

        return card;
    }

    deleteCard(cardId) {
        for (const columnName in this.columns) {
            const column = this.columns[columnName];
            const cardIndex = column.findIndex(card => card.id === cardId);
            
            if (cardIndex !== -1) {
                const deletedCard = column.splice(cardIndex, 1)[0];
                this.saveBoard();
                return deletedCard;
            }
        }

        throw new Error(`Card ${cardId} not found`);
    }

    processInProgressTasks() {
        const inProgressTasks = this.columns['in-progress'].slice(); // Create a copy
        
        inProgressTasks.forEach(task => {
            try {
                // Move all in-progress tasks to done
                this.moveCard(task.id, 'in-progress', 'done');
            } catch (error) {
                console.error(`Failed to process task ${task.id}:`, error);
            }
        });

        this.saveBoard();
    }

    listCards() {
        return this.columns;
    }
}

module.exports = KanbanBoard;