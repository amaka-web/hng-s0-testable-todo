// Todo Card functionality

document.addEventListener('DOMContentLoaded', () => {
    const checkbox = document.getElementById('todo-checkbox');
    const card = document.querySelector('.todo-card');
    const statusBadge = document.querySelector('[data-testid="test-todo-status"]');
    const timeRemainingEl = document.querySelector('[data-testid="test-todo-time-remaining"]');

    // Fixed due date: March 1, 2026 18:00 UTC
    const dueDate = new Date('2026-03-01T18:00:00Z');

    // Calculate and display time remaining
    function updateTimeRemaining() {
        const now = new Date();
        const diff = dueDate - now;

        let text;
        if (diff <= 0) {
            // Overdue
            const absDiff = Math.abs(diff);
            const hours = Math.floor(absDiff / (1000 * 60 * 60));
            const minutes = Math.floor((absDiff % (1000 * 60 * 60)) / (1000 * 60));

            if (hours > 0) {
                text = `Overdue by ${hours} hour${hours !== 1 ? 's' : ''}`;
            } else if (minutes > 0) {
                text = `Overdue by ${minutes} minute${minutes !== 1 ? 's' : ''}`;
            } else {
                text = 'Due now!';
            }
        } else {
            // Upcoming
            const days = Math.floor(diff / (1000 * 60 * 60 * 24));
            const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));

            if (days > 1) {
                text = `Due in ${days} days`;
            } else if (days === 1) {
                text = 'Due tomorrow';
            } else if (hours > 0) {
                text = `Due in ${hours} hour${hours !== 1 ? 's' : ''}`;
            } else {
                const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
                if (minutes > 0) {
                    text = `Due in ${minutes} minute${minutes !== 1 ? 's' : ''}`;
                } else {
                    text = 'Due now!';
                }
            }
        }

        timeRemainingEl.textContent = text;
    }

    // Initial calculation
    updateTimeRemaining();

    // Update every 60 seconds
    setInterval(updateTimeRemaining, 60000);

    // Checkbox toggle handler
    checkbox.addEventListener('change', () => {
        if (checkbox.checked) {
            card.classList.add('completed');
            statusBadge.textContent = 'Done';
            statusBadge.setAttribute('aria-label', 'Status: Done');
        } else {
            card.classList.remove('completed');
            statusBadge.textContent = 'Pending';
            statusBadge.setAttribute('aria-label', 'Status: Pending');
        }
    });
});
            tags: [section] // Add section as a tag
        };

        this.tasks.push(task);
        this.saveTasks();
        this.renderAllTasks();

        // Reset form
        this.taskForm.reset();
    }

    toggleTask(id) {
        const task = this.tasks.find(t => t.id === id);
        if (task) {
            task.completed = !task.completed;
            this.saveTasks();
            this.renderAllTasks();
        }
    }

    deleteTask(id) {
        this.tasks = this.tasks.filter(t => t.id !== id);
        this.saveTasks();
        this.renderAllTasks();
    }

    editTask(id) {
        const task = this.tasks.find(t => t.id === id);
        if (!task) return;

        // For now, just prompt for new title (could be enhanced with a modal)
        const newTitle = prompt('Edit task title:', task.title);
        if (newTitle && newTitle.trim()) {
            task.title = newTitle.trim();
            this.saveTasks();
            this.renderAllTasks();
        }
    }

    renderAllTasks() {
        // Clear all sections
        Object.values(this.sections).forEach(section => section.innerHTML = '');

        // Group tasks by section
        const tasksBySection = {};
        this.tasks.forEach(task => {
            if (!tasksBySection[task.section]) {
                tasksBySection[task.section] = [];
            }
            tasksBySection[task.section].push(task);
        });

        // Render tasks in each section
        Object.keys(this.sections).forEach(sectionName => {
            const sectionTasks = tasksBySection[sectionName] || [];
            const sectionElement = this.sections[sectionName];

            if (sectionTasks.length === 0) {
                sectionElement.innerHTML = '<p style="color: #a0aec0; font-style: italic;">No tasks yet</p>';
            } else {
                sectionTasks.forEach(task => {
                    const taskElement = this.createTaskElement(task);
                    sectionElement.appendChild(taskElement);
                });
            }
        });
    }

    createTaskElement(task) {
        const taskCard = document.createElement('div');
        taskCard.className = `task-card ${task.completed ? 'completed' : ''}`;

        const dueDateFormatted = task.dueDate ? new Date(task.dueDate).toLocaleDateString() : null;
        const timeRemaining = task.dueDate ? this.getTimeRemaining(task.dueDate) : null;

        taskCard.innerHTML = `
            <div class="task-header">
                <input type="checkbox" class="task-checkbox" ${task.completed ? 'checked' : ''} data-id="${task.id}">
                <div class="task-content">
                    <h3>${task.title}</h3>
                    ${task.description ? `<p>${task.description}</p>` : ''}
                    <div class="task-meta">
                        <span class="badge priority-${task.priority}">⚠️ ${task.priority.charAt(0).toUpperCase() + task.priority.slice(1)}</span>
                        <span class="badge status-${task.completed ? 'done' : 'pending'}">${task.completed ? 'Done' : 'Pending'}</span>
                    </div>
                    ${dueDateFormatted ? `<div class="task-due-date">Due: ${dueDateFormatted}</div>` : ''}
                    ${timeRemaining ? `<div class="task-time-remaining">${timeRemaining}</div>` : ''}
                    <div class="task-tags">
                        ${task.tags.map(tag => `<span>${tag}</span>`).join('')}
                    </div>
                    <div class="task-actions">
                        <button class="edit-btn" data-id="${task.id}">Edit</button>
                        <button class="delete-btn" data-id="${task.id}">Delete</button>
                    </div>
                </div>
            </div>
        `;

        // Add event listeners
        const checkbox = taskCard.querySelector('.task-checkbox');
        const editBtn = taskCard.querySelector('.edit-btn');
        const deleteBtn = taskCard.querySelector('.delete-btn');

        checkbox.addEventListener('change', () => this.toggleTask(task.id));
        editBtn.addEventListener('click', () => this.editTask(task.id));
        deleteBtn.addEventListener('click', () => this.deleteTask(task.id));

        return taskCard;
    }

    getTimeRemaining(dueDateStr) {
        const dueDate = new Date(dueDateStr);
        const now = new Date();
        const diff = dueDate - now;

        if (diff <= 0) {
            return 'Overdue';
        }

        const days = Math.floor(diff / (1000 * 60 * 60 * 24));
        const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));

        if (days > 0) {
            return `Due in ${days} day${days !== 1 ? 's' : ''}`;
        } else if (hours > 0) {
            return `Due in ${hours} hour${hours !== 1 ? 's' : ''}`;
        } else {
            return 'Due now!';
        }
    }

    startTimeUpdates() {
        // Update time remaining every minute
        setInterval(() => {
            this.renderAllTasks();
        }, 60000);
    }
}

// Initialize the app when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    new TodoApp();
});