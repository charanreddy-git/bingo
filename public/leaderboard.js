document.addEventListener("DOMContentLoaded", () => {
    const leaderboardBody = document.getElementById("leaderboard-body");
    const rowTemplate = document.getElementById("row-template");
    const timerText = document.getElementById("timer-text");

    let currentData = [];
    
    let contestStartTime = 0;
    let contestDuration = 0;
    
    async function fetchContestStatus() {
        try {
            const res = await fetch("/api/contest_status");
            if (res.ok) {
                const data = await res.json();
                contestStartTime = data.startTime;
                contestDuration = data.duration;
            }
        } catch (e) {
            console.error("Failed to fetch contest status", e);
        }
    }

    function updateTimerDisplay() {
        if (!contestStartTime) return;
        const now = Date.now();
        let timeLeft = 0;
        let isLive = false;
        
        if (now < contestStartTime) {
            timeLeft = Math.floor((contestStartTime - now) / 1000);
            isLive = false;
        } else {
            const end = contestStartTime + contestDuration;
            const diff = Math.floor((end - now) / 1000);
            timeLeft = diff > 0 ? diff : 0;
            isLive = true;
        }

        const h = Math.floor(timeLeft / 3600);
        const m = Math.floor((timeLeft % 3600) / 60);
        const s = timeLeft % 60;
        
        let formatted = "";
        if (h > 0) formatted += h.toString().padStart(2, "0") + ":";
        formatted += `${m.toString().padStart(2, "0")}:${s.toString().padStart(2, "0")}`;
        
        if (!isLive && timeLeft > 0) {
            timerText.textContent = `Starts in ${formatted}`;
        } else {
            timerText.textContent = formatted;
        }
    }

    setInterval(updateTimerDisplay, 1000);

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
            
            const myTeamId = localStorage.getItem('team_id');
            if (myTeamId && team.team_id === myTeamId) {
                rowDiv.classList.add('current-user');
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
