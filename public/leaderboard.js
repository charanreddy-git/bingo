document.addEventListener("DOMContentLoaded", () => {
    const leaderboardBody = document.getElementById("leaderboard-body");
    const rowTemplate = document.getElementById("row-template");
    const timerText = document.getElementById("timer-text");

    let currentData = [];
    
    // Timer logic
    let timeLeft = 300; // Default 5 minutes
    
    async function fetchContestStatus() {
        try {
            const res = await fetch("/api/contest_status");
            if (res.ok) {
                const data = await res.json();
                const now = Date.now();
                const end = data.startTime + data.duration;
                const diff = Math.floor((end - now) / 1000);
                timeLeft = diff > 0 ? diff : 0;
            }
        } catch (e) {
            console.error("Failed to fetch contest status", e);
        }
    }

    function updateTimerDisplay() {
        const minutes = Math.floor(timeLeft / 60);
        const seconds = timeLeft % 60;
        timerText.textContent = `${minutes.toString().padStart(2, "0")}:${seconds.toString().padStart(2, "0")}`;
    }

    setInterval(() => {
        if (timeLeft > 0) timeLeft--;
        updateTimerDisplay();
    }, 1000);

    // Initial timer fetch
    fetchContestStatus();

    // Leaderboard logic
    async function fetchLeaderboard() {
        try {
            const res = await fetch("/api/leaderboard");
            if (res.ok) {
                const data = await res.json();
                renderLeaderboard(data);
            }
        } catch (e) {
            console.error("Failed to fetch leaderboard", e);
        }
    }

    function renderLeaderboard(data) {
        if (!data || data.length === 0) {
            if (currentData.length !== 0) {
                leaderboardBody.innerHTML = '<div class="empty-state">Waiting for contest to begin...</div>';
                currentData = [];
            }
            return;
        }

        // Check if data is exactly the same to avoid unnecessary re-renders
        if (JSON.stringify(data) === JSON.stringify(currentData)) {
            return; 
        }
        
        currentData = data;
        
        // Remove empty state if present
        const emptyState = leaderboardBody.querySelector('.empty-state');
        if (emptyState) emptyState.remove();

        // Clear existing rows
        leaderboardBody.innerHTML = '';

        data.forEach((team, index) => {
            const rank = team.rank || (index + 1);
            
            // Clone template
            const clone = rowTemplate.content.cloneNode(true);
            const rowDiv = clone.querySelector('.row');
            
            // Add rank classes for top 3
            if (rank <= 3) {
                rowDiv.classList.add(`rank-${rank}`);
            }
            
            // Populate data
            clone.querySelector('.rank-badge').textContent = rank;
            clone.querySelector('.team-name').textContent = team.team_name || team.team;
            clone.querySelector('.team-language').textContent = team.language;
            clone.querySelector('.score').textContent = team.score;
            clone.querySelector('.solved').textContent = team.solved || 0;
            clone.querySelector('.bingos').textContent = team.bingo_lines || team.bingos || 0;
            
            // Add slight animation delay based on rank
            rowDiv.style.animationDelay = `${index * 0.05}s`;
            
            leaderboardBody.appendChild(clone);
        });
    }

    // Fetch immediately, then poll every 2 seconds
    fetchLeaderboard();
    setInterval(fetchLeaderboard, 2000);
});
