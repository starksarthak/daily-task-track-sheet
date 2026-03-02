const initialTasks = [
    {
        id: 'python',
        name: 'Python',
        goalMinutes: 90,
        color: '#f59e0b', // Yellow/Orange
        icon: 'fa-python',
        iconType: 'fa-brands'
    },
    {
        id: 'cpp',
        name: 'C++',
        goalMinutes: 90,
        color: '#3b82f6', // Blue
        icon: 'fa-code',
        iconType: 'fa-solid'
    },
    {
        id: 'math',
        name: 'Eng. Mathematics',
        goalMinutes: 60,
        color: '#ec4899', // Pink
        icon: 'fa-calculator',
        iconType: 'fa-solid'
    },
    {
        id: 'algebra',
        name: 'Modern Algebra',
        goalMinutes: 60,
        color: '#8b5cf6', // Purple
        icon: 'fa-subscript',
        iconType: 'fa-solid'
    }
];

let tasksData = JSON.parse(localStorage.getItem('dailyTrackerTasks')) || {};

// Initialize missing tasks in localStorage
initialTasks.forEach(t => {
    if (!tasksData[t.id]) {
        tasksData[t.id] = {
            spentSeconds: 0,
            isRunning: false,
            lastStartTime: null,
            isCompleted: false
        };
    } else {
        // If it was running when closed, calculate elapsed time since last un-paused state
        if (tasksData[t.id].isRunning && tasksData[t.id].lastStartTime) {
            const now = Date.now();
            const elapsed = Math.floor((now - tasksData[t.id].lastStartTime) / 1000);
            tasksData[t.id].spentSeconds += elapsed;
            tasksData[t.id].lastStartTime = now;
        } else {
            tasksData[t.id].isRunning = false; // reset running state if somehow stuck
        }
    }
});

let intervals = {};

function formatTime(totalSeconds) {
    const h = Math.floor(totalSeconds / 3600);
    const m = Math.floor((totalSeconds % 3600) / 60);
    const s = totalSeconds % 60;
    if (h > 0) {
        return `${h}:${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
    }
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
}

const container = document.getElementById('tasks-container');
const totalProgressFill = document.getElementById('total-progress');
const totalPercentageText = document.getElementById('total-percentage');

function saveToStorage() {
    localStorage.setItem('dailyTrackerTasks', JSON.stringify(tasksData));
}

function updateOverallProgress() {
    let totalGoalSec = 0;
    let totalSpentSec = 0;

    initialTasks.forEach(t => {
        totalGoalSec += t.goalMinutes * 60;
        let spent = tasksData[t.id].spentSeconds;
        if (spent > t.goalMinutes * 60) spent = t.goalMinutes * 60;
        totalSpentSec += spent;
    });

    const percent = Math.min(100, Math.floor((totalSpentSec / totalGoalSec) * 100));
    totalProgressFill.style.width = `${percent}%`;
    totalPercentageText.textContent = `${percent}% Completed`;
}

function renderTasks() {
    container.innerHTML = '';

    initialTasks.forEach(task => {
        const data = tasksData[task.id];
        const goalSeconds = task.goalMinutes * 60;
        const percent = Math.min(100, Math.floor((data.spentSeconds / goalSeconds) * 100));
        const deg = (percent / 100) * 360;

        const card = document.createElement('div');
        card.className = 'task-card';
        card.style.setProperty('--card-color', task.color);

        card.innerHTML = `
            <div class="task-icon">
                <i class="${task.iconType} ${task.icon}"></i>
            </div>
            <h2>${task.name}</h2>
            <div class="task-goal">Goal: ${task.goalMinutes >= 60 ? Math.floor(task.goalMinutes / 60) : ''} ${task.goalMinutes >= 60 ? (task.goalMinutes % 60 === 0 ? 'Hours' : 'Hr ' + (task.goalMinutes % 60) + ' Min') : task.goalMinutes + ' Min'}</div>
            
            <div class="circular-progress" id="circle-${task.id}" style="background: conic-gradient(${task.color} ${deg}deg, rgba(255,255,255,0.05) ${deg}deg)">
                <div class="inner-circle">
                    <div class="time-display" id="time-${task.id}">${formatTime(data.spentSeconds)}</div>
                    <div class="time-label">${percent}%</div>
                </div>
            </div>

            <div class="controls">
                ${!data.isRunning ?
                `<button class="btn btn-play" onclick="toggleTimer('${task.id}')" title="Play">
                        <i class="fa-solid fa-play"></i>
                    </button>` :
                `<button class="btn btn-pause" onclick="toggleTimer('${task.id}')" title="Pause">
                        <i class="fa-solid fa-pause"></i>
                    </button>`
            }
                <button class="btn btn-reset" onclick="resetTimer('${task.id}')" title="Reset">
                    <i class="fa-solid fa-rotate-right"></i>
                </button>
            </div>
            ${data.spentSeconds >= goalSeconds && !data.isCompleted ?
                `<button class="btn btn-done" onclick="markDone('${task.id}')"><i class="fa-solid fa-check"></i> Mark Done</button>` : ''
            }
            ${data.isCompleted ?
                `<div style="margin-top: 1rem; color: #10b981; font-weight: bold;"><i class="fa-solid fa-check-circle"></i> Completed</div>` : ''
            }
        `;
        container.appendChild(card);
    });
    updateOverallProgress();
}

window.toggleTimer = function (taskId) {
    const data = tasksData[taskId];
    if (data.isRunning) {
        // Pause
        data.isRunning = false;
        clearInterval(intervals[taskId]);
        data.lastStartTime = null;
    } else {
        // Start
        data.isRunning = true;
        data.lastStartTime = Date.now();
        intervals[taskId] = setInterval(() => {
            updateTimer(taskId);
        }, 1000);

        // Stop others to focus on one subject at a time
        initialTasks.forEach(t => {
            if (t.id !== taskId && tasksData[t.id].isRunning) {
                tasksData[t.id].isRunning = false;
                clearInterval(intervals[t.id]);
                tasksData[t.id].lastStartTime = null;
            }
        });
    }
    saveToStorage();
    renderTasks();
};

window.updateTimer = function (taskId) {
    const data = tasksData[taskId];
    if (data.isRunning) {
        const now = Date.now();
        const elapsed = Math.floor((now - data.lastStartTime) / 1000);
        data.spentSeconds += elapsed;
        data.lastStartTime = now;

        saveToStorage();

        // Update UI directly instead of full render to avoid flickering
        const task = initialTasks.find(t => t.id === taskId);
        const goalSeconds = task.goalMinutes * 60;
        const percent = Math.min(100, Math.floor((data.spentSeconds / goalSeconds) * 100));
        const deg = (percent / 100) * 360;

        const circle = document.getElementById(`circle-${taskId}`);
        const timeDisplay = document.getElementById(`time-${taskId}`);
        if (circle) {
            circle.style.background = `conic-gradient(${task.color} ${deg}deg, rgba(255,255,255,0.05) ${deg}deg)`;
            circle.querySelector('.time-label').textContent = `${percent}%`;
        }
        if (timeDisplay) {
            timeDisplay.textContent = formatTime(data.spentSeconds);
        }

        updateOverallProgress();

        if (data.spentSeconds >= goalSeconds && !data.isCompleted) {
            renderTasks(); // Re-render to show the "Mark Done" button when reached
        }
    }
};

window.resetTimer = function (taskId) {
    if (confirm('Are you sure you want to reset the timer for this task?')) {
        tasksData[taskId].spentSeconds = 0;
        tasksData[taskId].isRunning = false;
        tasksData[taskId].isCompleted = false;
        clearInterval(intervals[taskId]);
        saveToStorage();
        renderTasks();
    }
};

window.markDone = function (taskId) {
    tasksData[taskId].isCompleted = true;
    tasksData[taskId].isRunning = false;
    clearInterval(intervals[taskId]);
    saveToStorage();
    renderTasks();
};

// Start any existing running timers on load
initialTasks.forEach(t => {
    if (tasksData[t.id].isRunning) {
        tasksData[t.id].lastStartTime = Date.now();
        intervals[t.id] = setInterval(() => {
            updateTimer(t.id);
        }, 1000);
    }
});

renderTasks();
