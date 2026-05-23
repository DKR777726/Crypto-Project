// Rain Generator
        const rainContainer = document.getElementById('rain-container');
        let dropStyles = '';
        for (let i = 1; i <= 300; i++) {
            const drop = document.createElement('div'); drop.classList.add('drop'); rainContainer.appendChild(drop);
            const opacity = (Math.random() * 0.9).toFixed(2); const left = (Math.random() * 120).toFixed(2);
            const borderWidth = (Math.random() * 0.8).toFixed(2); const duration = ((Math.random() * 1.5) + 0.5).toFixed(2);
            const delay = ((Math.random() * 12.5) * -1).toFixed(2);
            dropStyles += `.drop:nth-child(${i + 4}) { opacity: ${opacity}; left: ${left}vw; border-left-width: ${borderWidth}vmin; animation: fall-${i} ${duration}s ${delay}s ease-in infinite; } @keyframes fall-${i} { ${Math.floor(Math.random() * 100)}% { transform: rotate(var(--angle)) translateX(0); } to { transform: rotate(var(--angle)) translateX(calc(100vh + 5vmin)); } }`;
        }
        const styleTag = document.createElement('style'); styleTag.innerHTML = dropStyles; document.head.appendChild(styleTag);

        // 3D Name Prompt, Cinematic Welcome & Timer Start
        const nameOverlay = document.getElementById('namePromptOverlay');
        const userNameInput = document.getElementById('userNameInput');
        const submitNameBtn = document.getElementById('submitNameBtn');
        const cinematicWelcome = document.getElementById('cinematicWelcome');
        const cinematicText = document.getElementById('cinematicText');
        const introWrapper = document.getElementById('introWrapper');
        const timerEl = document.getElementById('cyberTimer');
        let timeLeft = 20; let timerInterval;

        function submitName() {
            const name = userNameInput.value.trim() || 'Agent';
            nameOverlay.classList.add('hidden'); 
            
            cinematicText.innerHTML = `WELCOME, ${name}<span class="cinematic-subtext">SYSTEM UNLOCKED</span>`;
            cinematicWelcome.classList.add('active'); 
            
            setTimeout(() => {
                cinematicWelcome.classList.remove('active'); 
                setTimeout(() => {
                    introWrapper.classList.add('active'); 
                    timerEl.style.display = 'block';
                    timerInterval = setInterval(() => {
                        timeLeft--;
                        timerEl.innerText = `System Breach in: ${timeLeft}s`;
                        if (timeLeft < 0) { timerEl.classList.add('negative'); }
                    }, 1000);
                }, 800); 
            }, 3000); 
        }

        submitNameBtn.addEventListener('click', submitName);
        userNameInput.addEventListener('keypress', (e) => { if (e.key === 'Enter') submitName(); });

        // Gooey Buttons Mouse Tracking
        const gooeyBtns = document.querySelectorAll('.btn-gooey');
        gooeyBtns.forEach(btn => {
            btn.addEventListener('pointermove', (e) => {
                const rect = btn.getBoundingClientRect();
                btn.style.setProperty('--x', ((e.clientX - rect.left) / rect.width) * 100);
                btn.style.setProperty('--y', ((e.clientY - rect.top) / rect.height) * 100);
            });
        });

        // Modal Logic for Guided Cards
        const modal = document.getElementById('cardModal');
        const modalTitle = document.getElementById('modalTitle');
        const modalBody = document.getElementById('modalBody');

        window.openModal = function(title, text) {
            modalTitle.innerText = title;
            modalBody.innerText = text;
            modal.classList.add('active');
        }
        window.closeModal = function() { modal.classList.remove('active'); }

        // UI Toggle (Main Screen to Dashboard)
        const dashboard = document.getElementById('dashboard');
        const closeBtn = document.getElementById('closeBtn');

        document.getElementById('gooeyBtn').addEventListener('click', () => {
            introWrapper.classList.remove('active');
            introWrapper.classList.add('hidden');
            setTimeout(() => { dashboard.classList.add('active'); }, 400);
        });

        closeBtn.addEventListener('click', () => {
            dashboard.classList.remove('active');
            setTimeout(() => { 
                introWrapper.classList.remove('hidden'); 
                introWrapper.classList.add('active'); 
            }, 500);
        });

        // Tab Switching Logic (Overrides original JS switchTab)
        const tabsNav = document.getElementById('mainTabs');
        const anchors = Array.from(tabsNav.querySelectorAll('a'));
        const panels = document.querySelectorAll('.crypto-panel');

        window.switchTabUI = function(event, targetPanelId) {
            event.preventDefault();
            const clickedAnchor = event.target.closest('a');
            if (!clickedAnchor) return;
            anchors.forEach(a => a.dataset.active = (clickedAnchor === a));
            panels.forEach(p => {
                p.classList.remove('active');
                if (p.id === targetPanelId) p.classList.add('active');
            });
        };