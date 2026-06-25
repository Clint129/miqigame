// ============================================================
// 米奇妙妙屋 - 横版闯关游戏
// ============================================================

window.Game = (function() {
    'use strict';

    // ==================== 游戏常量 ====================
    const TILE_SIZE = 32;
    const GRAVITY = 1800;
    const MAX_FALL_SPEED = 900;
    const FRICTION = 0.85;
    
    const GAME_STATE = {
        MENU: 'menu',
        CHARACTER_SELECT: 'character_select',
        LEVEL_SELECT: 'level_select',
        INSTRUCTIONS: 'instructions',
        SETTINGS: 'settings',
        PLAYING: 'playing',
        PAUSED: 'paused',
        GAME_OVER: 'game_over',
        LEVEL_COMPLETE: 'level_complete',
        VICTORY: 'victory'
    };

    // ==================== 角色数据 ====================
    const CHARACTERS = {
        wang: {
            name: '小王',
            color: '#FF6B6B',
            secondaryColor: '#EE5A5A',
            speed: 280,
            jumpPower: 550,
            maxHealth: 3,
            skillName: '冲刺攻击',
            skillCooldown: 8,
            specialName: '加速',
            specialCooldown: 12,
            description: '平衡型角色，容错率高'
        },
        sun: {
            name: '小孙',
            color: '#4ECDC4',
            secondaryColor: '#44A08D',
            speed: 350,
            jumpPower: 520,
            maxHealth: 2,
            skillName: '二段跳',
            skillCooldown: 0.5,
            specialName: '空中冲刺',
            specialCooldown: 6,
            description: '高机动角色，跳跃最高'
        },
        yang: {
            name: '小杨',
            color: '#9B59B6',
            secondaryColor: '#8E44AD',
            speed: 240,
            jumpPower: 500,
            maxHealth: 3,
            skillName: '能量弹',
            skillCooldown: 3,
            specialName: '三连射',
            specialCooldown: 10,
            description: '远程攻击，输出最高'
        },
        he: {
            name: '小何',
            color: '#F39C12',
            secondaryColor: '#E67E22',
            speed: 200,
            jumpPower: 480,
            maxHealth: 5,
            skillName: '护盾',
            skillCooldown: 15,
            specialName: '震地波',
            specialCooldown: 12,
            description: '坦克角色，血量最高'
        }
    };

    // ==================== 全局变量 ====================
    let canvas, ctx;
    let gameState = GAME_STATE.MENU;
    let lastTime = 0;
    let deltaTime = 0;
    let camera = { x: 0, y: 0 };
    let viewWidth = 800;
    let viewHeight = 600;
    
    let input = {
        left: false,
        right: false,
        up: false,
        down: false,
        jump: false,
        jumpPressed: false,
        skill: false,
        skillPressed: false,
        special: false,
        specialPressed: false
    };

    let player = null;
    let currentLevel = 0;
    let coins = 0;
    let totalCoins = 0;
    let selectedCharacter = 'wang';
    let unlockedLevels = 1;
    
    let platforms = [];
    let enemies = [];
    let coinsList = [];
    let items = [];
    let projectiles = [];
    let particles = [];
    let flags = [];
    let decorations = [];
    let boss = null;
    
    let levelWidth = 0;
    let levelHeight = 0;
    let groundY = 0;
    
    let audioCtx = null;
    let soundEnabled = true;
    let musicEnabled = true;
    let musicOscillator = null;
    let musicGain = null;

    let menuSelection = 0;
    let menuItems = ['开始游戏', '角色选择', '关卡选择', '游戏说明', '设置'];
    let characterIndex = 0;
    let levelIndex = 0;
    let settingsSelection = 0;

    // ==================== 音效系统 ====================
    function initAudio() {
        if (!audioCtx) {
            audioCtx = new (window.AudioContext || window.webkitAudioContext)();
        }
    }

    function playSound(type) {
        if (!soundEnabled || !audioCtx) return;
        
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.connect(gain);
        gain.connect(audioCtx.destination);
        
        switch(type) {
            case 'jump':
                osc.frequency.setValueAtTime(400, audioCtx.currentTime);
                osc.frequency.exponentialRampToValueAtTime(600, audioCtx.currentTime + 0.1);
                gain.gain.setValueAtTime(0.3, audioCtx.currentTime);
                gain.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.1);
                osc.start();
                osc.stop(audioCtx.currentTime + 0.1);
                break;
            case 'coin':
                osc.frequency.setValueAtTime(800, audioCtx.currentTime);
                osc.frequency.exponentialRampToValueAtTime(1200, audioCtx.currentTime + 0.08);
                gain.gain.setValueAtTime(0.25, audioCtx.currentTime);
                gain.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.1);
                osc.start();
                osc.stop(audioCtx.currentTime + 0.1);
                break;
            case 'hit':
                osc.type = 'sawtooth';
                osc.frequency.setValueAtTime(200, audioCtx.currentTime);
                osc.frequency.exponentialRampToValueAtTime(50, audioCtx.currentTime + 0.2);
                gain.gain.setValueAtTime(0.3, audioCtx.currentTime);
                gain.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.2);
                osc.start();
                osc.stop(audioCtx.currentTime + 0.2);
                break;
            case 'stomp':
                osc.type = 'square';
                osc.frequency.setValueAtTime(300, audioCtx.currentTime);
                osc.frequency.exponentialRampToValueAtTime(100, audioCtx.currentTime + 0.15);
                gain.gain.setValueAtTime(0.25, audioCtx.currentTime);
                gain.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.15);
                osc.start();
                osc.stop(audioCtx.currentTime + 0.15);
                break;
            case 'shoot':
                osc.type = 'triangle';
                osc.frequency.setValueAtTime(900, audioCtx.currentTime);
                osc.frequency.exponentialRampToValueAtTime(400, audioCtx.currentTime + 0.12);
                gain.gain.setValueAtTime(0.2, audioCtx.currentTime);
                gain.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.12);
                osc.start();
                osc.stop(audioCtx.currentTime + 0.12);
                break;
            case 'powerup':
                osc.frequency.setValueAtTime(400, audioCtx.currentTime);
                osc.frequency.exponentialRampToValueAtTime(800, audioCtx.currentTime + 0.1);
                osc.frequency.exponentialRampToValueAtTime(1200, audioCtx.currentTime + 0.2);
                gain.gain.setValueAtTime(0.25, audioCtx.currentTime);
                gain.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.3);
                osc.start();
                osc.stop(audioCtx.currentTime + 0.3);
                break;
            case 'victory':
                playVictoryMelody();
                break;
            case 'death':
                osc.type = 'sawtooth';
                osc.frequency.setValueAtTime(400, audioCtx.currentTime);
                osc.frequency.exponentialRampToValueAtTime(50, audioCtx.currentTime + 0.5);
                gain.gain.setValueAtTime(0.3, audioCtx.currentTime);
                gain.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.5);
                osc.start();
                osc.stop(audioCtx.currentTime + 0.5);
                break;
        }
    }

    function playVictoryMelody() {
        if (!soundEnabled || !audioCtx) return;
        const notes = [523, 659, 784, 1047];
        notes.forEach((freq, i) => {
            const osc = audioCtx.createOscillator();
            const gain = audioCtx.createGain();
            osc.connect(gain);
            gain.connect(audioCtx.destination);
            osc.frequency.setValueAtTime(freq, audioCtx.currentTime + i * 0.15);
            gain.gain.setValueAtTime(0.2, audioCtx.currentTime + i * 0.15);
            gain.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + i * 0.15 + 0.2);
            osc.start(audioCtx.currentTime + i * 0.15);
            osc.stop(audioCtx.currentTime + i * 0.15 + 0.2);
        });
    }

    // ==================== 本地存档 ====================
    function loadSave() {
        try {
            const save = localStorage.getItem('miqi_save');
            if (save) {
                const data = JSON.parse(save);
                unlockedLevels = data.unlockedLevels || 1;
                totalCoins = data.totalCoins || 0;
                selectedCharacter = data.selectedCharacter || 'wang';
                soundEnabled = data.soundEnabled !== false;
                musicEnabled = data.musicEnabled !== false;
            }
        } catch(e) {
            console.log('读取存档失败', e);
        }
    }

    function saveGame() {
        try {
            const data = {
                unlockedLevels: unlockedLevels,
                totalCoins: totalCoins,
                selectedCharacter: selectedCharacter,
                soundEnabled: soundEnabled,
                musicEnabled: musicEnabled
            };
            localStorage.setItem('miqi_save', JSON.stringify(data));
        } catch(e) {
            console.log('保存失败', e);
        }
    }

    // ==================== 初始化 ====================
    function init() {
        canvas = document.getElementById('gameCanvas');
        ctx = canvas.getContext('2d');
        ctx.imageSmoothingEnabled = false;
        
        loadSave();
        resizeCanvas();
        window.addEventListener('resize', resizeCanvas);
        
        setupInput();
        setupMobileControls();
        setupUI();
        
        requestAnimationFrame(gameLoop);
    }

    function resizeCanvas() {
        const w = window.innerWidth;
        const h = window.innerHeight;
        
        canvas.width = w;
        canvas.height = h;
        viewWidth = canvas.width;
        viewHeight = canvas.height;
        groundY = viewHeight - TILE_SIZE * 2;
    }

    function handleCanvasClick(e) {
        const rect = canvas.getBoundingClientRect();
        const scaleX = canvas.width / rect.width;
        const scaleY = canvas.height / rect.height;
        const x = (e.clientX - rect.left) * scaleX;
        const y = (e.clientY - rect.top) * scaleY;
        
        initAudio();
        
        switch(gameState) {
            case GAME_STATE.MENU:
                handleMenuClick(x, y);
                break;
            case GAME_STATE.CHARACTER_SELECT:
                handleCharacterSelectClick(x, y);
                break;
            case GAME_STATE.LEVEL_SELECT:
                handleLevelSelectClick(x, y);
                break;
            case GAME_STATE.INSTRUCTIONS:
                gameState = GAME_STATE.MENU;
                break;
            case GAME_STATE.SETTINGS:
                handleSettingsClick(x, y);
                break;
        }
    }

    function handleMenuClick(x, y) {
        const startY = 230;
        const spacing = 55;
        for (let i = 0; i < menuItems.length; i++) {
            const itemY = startY + i * spacing - 25;
            if (x >= viewWidth/2 - 150 && x <= viewWidth/2 + 150 &&
                y >= itemY && y <= itemY + 45) {
                menuSelection = i;
                executeMenuAction(i);
                return;
            }
        }
    }

    function handleCharacterSelectClick(x, y) {
        const chars = Object.keys(CHARACTERS);
        const cardWidth = 150;
        const cardHeight = 220;
        const totalWidth = chars.length * (cardWidth + 20) - 20;
        const startX = (viewWidth - totalWidth) / 2;
        const cardY = 110;
        
        for (let i = 0; i < chars.length; i++) {
            const cardX = startX + i * (cardWidth + 20);
            if (x >= cardX && x <= cardX + cardWidth &&
                y >= cardY && y <= cardY + cardHeight) {
                characterIndex = i;
                selectedCharacter = chars[i];
                saveGame();
                gameState = GAME_STATE.LEVEL_SELECT;
                levelIndex = 0;
                return;
            }
        }
    }

    function handleLevelSelectClick(x, y) {
        const levels = 3;
        const cardWidth = 180;
        const cardHeight = 200;
        const totalWidth = levels * (cardWidth + 30) - 30;
        const startX = (viewWidth - totalWidth) / 2;
        const cardY = 130;
        
        for (let i = 0; i < levels; i++) {
            if (i >= unlockedLevels) continue;
            const cardX = startX + i * (cardWidth + 30);
            if (x >= cardX && x <= cardX + cardWidth &&
                y >= cardY && y <= cardY + cardHeight) {
                levelIndex = i;
                startLevel(i);
                return;
            }
        }
    }

    function handleSettingsClick(x, y) {
        const startY = 160;
        const spacing = 60;
        for (let i = 0; i < 3; i++) {
            const itemY = startY + i * spacing - 20;
            if (x >= viewWidth/2 - 200 && x <= viewWidth/2 + 200 &&
                y >= itemY && y <= itemY + 45) {
                settingsSelection = i;
                toggleSetting(i);
                return;
            }
        }
    }

    function setupInput() {
        canvas.addEventListener('click', handleCanvasClick);
        
        document.addEventListener('keydown', (e) => {
            if (gameState === GAME_STATE.MENU) {
                handleMenuKeyDown(e);
                return;
            }
            if (gameState === GAME_STATE.CHARACTER_SELECT) {
                handleCharacterSelectKey(e);
                return;
            }
            if (gameState === GAME_STATE.LEVEL_SELECT) {
                handleLevelSelectKey(e);
                return;
            }
            if (gameState === GAME_STATE.SETTINGS) {
                handleSettingsKey(e);
                return;
            }
            if (gameState === GAME_STATE.INSTRUCTIONS) {
                if (e.key === 'Escape' || e.key === 'Enter') {
                    gameState = GAME_STATE.MENU;
                }
                return;
            }
            if (gameState === GAME_STATE.PLAYING) {
                handleGameKeyDown(e);
                return;
            }
            if (gameState === GAME_STATE.PAUSED) {
                if (e.key === 'Escape' || e.key === 'p' || e.key === 'P') {
                    resumeGame();
                }
                return;
            }
        });
        
        document.addEventListener('keyup', (e) => {
            switch(e.key.toLowerCase()) {
                case 'a':
                case 'arrowleft':
                    input.left = false;
                    break;
                case 'd':
                case 'arrowright':
                    input.right = false;
                    break;
                case 'w':
                case 'arrowup':
                case ' ':
                    input.jump = false;
                    break;
                case 's':
                case 'arrowdown':
                    input.down = false;
                    break;
                case 'j':
                    input.skill = false;
                    break;
                case 'k':
                    input.special = false;
                    break;
            }
        });
    }

    function handleMenuKeyDown(e) {
        switch(e.key) {
            case 'ArrowUp':
            case 'w':
            case 'W':
                menuSelection = (menuSelection - 1 + menuItems.length) % menuItems.length;
                break;
            case 'ArrowDown':
            case 's':
            case 'S':
                menuSelection = (menuSelection + 1) % menuItems.length;
                break;
            case 'Enter':
            case ' ':
                executeMenuAction(menuSelection);
                break;
        }
    }

    function handleCharacterSelectKey(e) {
        const chars = Object.keys(CHARACTERS);
        switch(e.key) {
            case 'ArrowLeft':
            case 'a':
            case 'A':
                characterIndex = (characterIndex - 1 + chars.length) % chars.length;
                selectedCharacter = chars[characterIndex];
                break;
            case 'ArrowRight':
            case 'd':
            case 'D':
                characterIndex = (characterIndex + 1) % chars.length;
                selectedCharacter = chars[characterIndex];
                break;
            case 'Enter':
            case ' ':
                saveGame();
                gameState = GAME_STATE.LEVEL_SELECT;
                levelIndex = 0;
                break;
            case 'Escape':
                gameState = GAME_STATE.MENU;
                break;
        }
    }

    function handleLevelSelectKey(e) {
        const maxLevel = Math.min(unlockedLevels, 3);
        switch(e.key) {
            case 'ArrowLeft':
            case 'a':
            case 'A':
                levelIndex = Math.max(0, levelIndex - 1);
                break;
            case 'ArrowRight':
            case 'd':
            case 'D':
                levelIndex = Math.min(maxLevel - 1, levelIndex + 1);
                break;
            case 'Enter':
            case ' ':
                startLevel(levelIndex);
                break;
            case 'Escape':
                gameState = GAME_STATE.CHARACTER_SELECT;
                break;
        }
    }

    function handleSettingsKey(e) {
        switch(e.key) {
            case 'ArrowUp':
            case 'w':
            case 'W':
                settingsSelection = Math.max(0, settingsSelection - 1);
                break;
            case 'ArrowDown':
            case 's':
            case 'S':
                settingsSelection = Math.min(2, settingsSelection + 1);
                break;
            case 'ArrowLeft':
            case 'ArrowRight':
            case 'Enter':
            case ' ':
                toggleSetting(settingsSelection);
                break;
            case 'Escape':
                saveGame();
                gameState = GAME_STATE.MENU;
                break;
        }
    }

    function handleGameKeyDown(e) {
        switch(e.key.toLowerCase()) {
            case 'a':
            case 'arrowleft':
                input.left = true;
                break;
            case 'd':
            case 'arrowright':
                input.right = true;
                break;
            case 'w':
            case 'arrowup':
            case ' ':
                if (!input.jump) input.jumpPressed = true;
                input.jump = true;
                break;
            case 's':
            case 'arrowdown':
                input.down = true;
                break;
            case 'j':
                if (!input.skill) input.skillPressed = true;
                input.skill = true;
                break;
            case 'k':
                if (!input.special) input.specialPressed = true;
                input.special = true;
                break;
            case 'escape':
            case 'p':
                pauseGame();
                break;
        }
    }

    function executeMenuAction(index) {
        switch(index) {
            case 0:
                gameState = GAME_STATE.CHARACTER_SELECT;
                characterIndex = Object.keys(CHARACTERS).indexOf(selectedCharacter);
                if (characterIndex < 0) characterIndex = 0;
                break;
            case 1:
                gameState = GAME_STATE.CHARACTER_SELECT;
                characterIndex = Object.keys(CHARACTERS).indexOf(selectedCharacter);
                if (characterIndex < 0) characterIndex = 0;
                break;
            case 2:
                gameState = GAME_STATE.LEVEL_SELECT;
                levelIndex = 0;
                break;
            case 3:
                gameState = GAME_STATE.INSTRUCTIONS;
                break;
            case 4:
                gameState = GAME_STATE.SETTINGS;
                settingsSelection = 0;
                break;
        }
    }

    function toggleSetting(index) {
        switch(index) {
            case 0:
                soundEnabled = !soundEnabled;
                break;
            case 1:
                musicEnabled = !musicEnabled;
                break;
            case 2:
                localStorage.removeItem('miqi_save');
                unlockedLevels = 1;
                totalCoins = 0;
                break;
        }
        saveGame();
    }

    // ==================== 移动端控制 ====================
    function setupMobileControls() {
        const isMobile = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent)
            || 'ontouchstart' in window;
        
        if (isMobile) {
            document.getElementById('mobileControls').classList.remove('hidden');
            setupJoystick();
            setupActionButtons();
        }
    }

    function setupJoystick() {
        const joystick = document.getElementById('joystick');
        const knob = document.getElementById('joystickKnob');
        const maxDist = 30;
        let touchId = null;
        let startX = 0, startY = 0;
        
        function updateKnob(dx, dy) {
            const dist = Math.sqrt(dx*dx + dy*dy);
            if (dist > maxDist) {
                dx = dx / dist * maxDist;
                dy = dy / dist * maxDist;
            }
            knob.style.transform = `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px))`;
            
            const threshold = 10;
            input.left = dx < -threshold;
            input.right = dx > threshold;
        }
        
        function resetJoystick() {
            knob.style.transform = 'translate(-50%, -50%)';
            input.left = false;
            input.right = false;
            touchId = null;
        }
        
        joystick.addEventListener('touchstart', (e) => {
            e.preventDefault();
            const touch = e.changedTouches[0];
            touchId = touch.identifier;
            const rect = joystick.getBoundingClientRect();
            startX = rect.left + rect.width / 2;
            startY = rect.top + rect.height / 2;
            updateKnob(touch.clientX - startX, touch.clientY - startY);
        });
        
        joystick.addEventListener('touchmove', (e) => {
            e.preventDefault();
            for (let i = 0; i < e.changedTouches.length; i++) {
                const touch = e.changedTouches[i];
                if (touch.identifier === touchId) {
                    updateKnob(touch.clientX - startX, touch.clientY - startY);
                    break;
                }
            }
        });
        
        joystick.addEventListener('touchend', (e) => {
            e.preventDefault();
            for (let i = 0; i < e.changedTouches.length; i++) {
                if (e.changedTouches[i].identifier === touchId) {
                    resetJoystick();
                    break;
                }
            }
        });
        
        joystick.addEventListener('touchcancel', (e) => {
            e.preventDefault();
            resetJoystick();
        });
    }

    function setupActionButtons() {
        const jumpBtn = document.getElementById('jumpBtn');
        const skillBtn = document.getElementById('skillBtn');
        const specialBtn = document.getElementById('specialBtn');
        
        function addTouchEvents(btn, prop) {
            btn.addEventListener('touchstart', (e) => {
                e.preventDefault();
                initAudio();
                if (!input[prop]) input[prop + 'Pressed'] = true;
                input[prop] = true;
            });
            btn.addEventListener('touchend', (e) => {
                e.preventDefault();
                input[prop] = false;
            });
            btn.addEventListener('touchcancel', (e) => {
                e.preventDefault();
                input[prop] = false;
            });
        }
        
        addTouchEvents(jumpBtn, 'jump');
        addTouchEvents(skillBtn, 'skill');
        addTouchEvents(specialBtn, 'special');
    }

    function setupUI() {
        document.getElementById('pauseBtn').addEventListener('click', () => {
            if (gameState === GAME_STATE.PLAYING) pauseGame();
        });
        
        const pauseBtns = document.querySelectorAll('#pauseMenu .menu-btn');
        if (pauseBtns[0]) pauseBtns[0].addEventListener('click', resumeGame);
        if (pauseBtns[1]) pauseBtns[1].addEventListener('click', restartLevel);
        if (pauseBtns[2]) pauseBtns[2].addEventListener('click', backToMenu);
        
        const gameOverBtns = document.querySelectorAll('#gameOverMenu .menu-btn');
        if (gameOverBtns[0]) gameOverBtns[0].addEventListener('click', restartLevel);
        if (gameOverBtns[1]) gameOverBtns[1].addEventListener('click', backToMenu);
        
        const levelCompleteBtns = document.querySelectorAll('#levelCompleteMenu .menu-btn');
        if (levelCompleteBtns[0]) levelCompleteBtns[0].addEventListener('click', nextLevel);
        if (levelCompleteBtns[1]) levelCompleteBtns[1].addEventListener('click', restartLevel);
        if (levelCompleteBtns[2]) levelCompleteBtns[2].addEventListener('click', backToMenu);
    }

    // ==================== 玩家类 ====================
    class Player {
        constructor(x, y, charType) {
            this.char = CHARACTERS[charType];
            this.charType = charType;
            this.x = x;
            this.y = y;
            this.width = 28;
            this.height = 36;
            this.vx = 0;
            this.vy = 0;
            this.onGround = false;
            this.facingRight = true;
            this.health = this.char.maxHealth;
            this.maxHealth = this.char.maxHealth;
            this.invincible = 0;
            this.skillCooldown = 0;
            this.specialCooldown = 0;
            this.jumpCount = 0;
            this.maxJumps = charType === 'sun' ? 2 : 1;
            this.dashing = 0;
            this.shieldActive = false;
            this.shieldTimer = 0;
            this.speedBoost = 0;
            this.invincibleStar = 0;
            this.animFrame = 0;
            this.animTimer = 0;
            this.dead = false;
            this.deathTimer = 0;
        }

        update(dt) {
            if (this.dead) {
                this.deathTimer += dt;
                this.vy += GRAVITY * dt;
                this.y += this.vy * dt;
                return;
            }

            const speed = this.char.speed * (this.speedBoost > 0 ? 1.5 : 1) * (this.dashing > 0 ? 2 : 1);
            
            if (this.dashing > 0) {
                this.dashing -= dt;
            }
            if (this.speedBoost > 0) {
                this.speedBoost -= dt;
            }
            if (this.invincible > 0) {
                this.invincible -= dt;
            }
            if (this.invincibleStar > 0) {
                this.invincibleStar -= dt;
            }
            if (this.shieldActive) {
                this.shieldTimer -= dt;
                if (this.shieldTimer <= 0) this.shieldActive = false;
            }
            if (this.skillCooldown > 0) this.skillCooldown -= dt;
            if (this.specialCooldown > 0) this.specialCooldown -= dt;

            if (input.left) {
                this.vx = -speed;
                this.facingRight = false;
            } else if (input.right) {
                this.vx = speed;
                this.facingRight = true;
            } else {
                this.vx *= FRICTION;
                if (Math.abs(this.vx) < 10) this.vx = 0;
            }

            if (input.jumpPressed) {
                this.tryJump();
            }

            if (input.skillPressed && this.skillCooldown <= 0) {
                this.useSkill();
            }

            if (input.specialPressed && this.specialCooldown <= 0) {
                this.useSpecial();
            }

            this.vy += GRAVITY * dt;
            if (this.vy > MAX_FALL_SPEED) this.vy = MAX_FALL_SPEED;

            this.moveAndCollide(dt);

            this.animTimer += dt;
            if (this.animTimer > 0.1) {
                this.animTimer = 0;
                this.animFrame = (this.animFrame + 1) % 4;
            }

            if (this.y > levelHeight + 200) {
                this.die();
            }
        }

        tryJump() {
            if (this.onGround) {
                this.vy = -this.char.jumpPower;
                this.onGround = false;
                this.jumpCount = 1;
                playSound('jump');
            } else if (this.charType === 'sun' && this.jumpCount < this.maxJumps && this.skillCooldown <= 0) {
                this.vy = -this.char.jumpPower * 0.9;
                this.jumpCount++;
                this.skillCooldown = this.char.skillCooldown;
                playSound('jump');
                for (let i = 0; i < 8; i++) {
                    particles.push(new Particle(
                        this.x + this.width/2,
                        this.y + this.height,
                        (Math.random() - 0.5) * 100,
                        Math.random() * 50 + 20,
                        '#4ECDC4',
                        0.3
                    ));
                }
            }
        }

        useSkill() {
            switch(this.charType) {
                case 'wang':
                    this.dashing = 0.5;
                    this.skillCooldown = this.char.skillCooldown;
                    playSound('powerup');
                    break;
                case 'sun':
                    break;
                case 'yang':
                    this.shootProjectile(false);
                    this.skillCooldown = this.char.skillCooldown;
                    playSound('shoot');
                    break;
                case 'he':
                    this.shieldActive = true;
                    this.shieldTimer = 5;
                    this.skillCooldown = this.char.skillCooldown;
                    playSound('powerup');
                    break;
            }
        }

        useSpecial() {
            switch(this.charType) {
                case 'wang':
                    this.speedBoost = 5;
                    this.specialCooldown = this.char.specialCooldown;
                    playSound('powerup');
                    break;
                case 'sun':
                    this.dashing = 0.3;
                    this.vy = -300;
                    this.specialCooldown = this.char.specialCooldown;
                    playSound('jump');
                    break;
                case 'yang':
                    this.shootProjectile(true);
                    this.specialCooldown = this.char.specialCooldown;
                    playSound('shoot');
                    break;
                case 'he':
                    this.slamDown();
                    this.specialCooldown = this.char.specialCooldown;
                    playSound('hit');
                    break;
            }
        }

        shootProjectile(isTriple) {
            const dir = this.facingRight ? 1 : -1;
            const startX = this.x + this.width/2 + dir * 20;
            const startY = this.y + this.height/2;
            
            if (isTriple) {
                for (let i = -1; i <= 1; i++) {
                    projectiles.push(new Projectile(startX, startY, dir * 500, i * 100, 'player', 1));
                }
            } else {
                projectiles.push(new Projectile(startX, startY, dir * 500, 0, 'player', 1));
            }
        }

        slamDown() {
            this.vy = 800;
            for (let i = 0; i < 12; i++) {
                const angle = (i / 12) * Math.PI * 2;
                particles.push(new Particle(
                    this.x + this.width/2,
                    this.y + this.height,
                    Math.cos(angle) * 200,
                    -Math.abs(Math.sin(angle) * 150) - 50,
                    '#F39C12',
                    0.5
                ));
            }
        }

        moveAndCollide(dt) {
            this.x += this.vx * dt;
            this.resolveHorizontalCollision();
            
            this.y += this.vy * dt;
            this.resolveVerticalCollision();
        }

        resolveHorizontalCollision() {
            for (let plat of platforms) {
                if (this.intersects(plat)) {
                    if (this.vx > 0) {
                        this.x = plat.x - this.width;
                    } else if (this.vx < 0) {
                        this.x = plat.x + plat.width;
                    }
                    this.vx = 0;
                }
            }
            
            if (this.x < 0) this.x = 0;
            if (this.x + this.width > levelWidth) this.x = levelWidth - this.width;
        }

        resolveVerticalCollision() {
            this.onGround = false;
            for (let plat of platforms) {
                if (this.intersects(plat)) {
                    if (this.vy > 0) {
                        this.y = plat.y - this.height;
                        this.vy = 0;
                        this.onGround = true;
                        this.jumpCount = 0;
                        
                        if (this.charType === 'he' && this.vy === 0 && this.y + this.height === plat.y) {
                        }
                    } else if (this.vy < 0) {
                        this.y = plat.y + plat.height;
                        this.vy = 0;
                        
                        if (plat.type === 'brick' && plat.hittable && !plat.hit) {
                            plat.hit = true;
                            this.hitBrick(plat);
                        }
                    }
                }
            }
        }

        hitBrick(plat) {
            playSound('hit');
            for (let i = 0; i < 6; i++) {
                particles.push(new Particle(
                    plat.x + plat.width/2,
                    plat.y + plat.height/2,
                    (Math.random() - 0.5) * 200,
                    -Math.random() * 200 - 100,
                    plat.color || '#B87333',
                    0.5
                ));
            }
            
            if (plat.item) {
                items.push(new Item(plat.x + plat.width/2 - 12, plat.y - 28, plat.item));
                plat.item = null;
            }
        }

        intersects(rect) {
            return this.x < rect.x + rect.width &&
                   this.x + this.width > rect.x &&
                   this.y < rect.y + rect.height &&
                   this.y + this.height > rect.y;
        }

        takeDamage(direction = 0) {
            if (this.invincible > 0 || this.invincibleStar > 0 || this.dead) return false;
            
            if (this.shieldActive) {
                this.shieldActive = false;
                this.shieldTimer = 0;
                this.invincible = 1;
                playSound('hit');
                return false;
            }
            
            this.health--;
            this.invincible = 1.5;
            playSound('hit');
            
            if (direction !== 0) {
                this.vx = direction * 200;
                this.vy = -300;
            }
            
            if (this.health <= 0) {
                this.die();
            }
            
            updateHUD();
            return true;
        }

        die() {
            if (this.dead) return;
            this.dead = true;
            this.vy = -500;
            playSound('death');
            setTimeout(() => {
                gameOver();
            }, 1500);
        }

        draw(ctx, camX, camY) {
            const sx = Math.floor(this.x - camX);
            const sy = Math.floor(this.y - camY);
            
            if (this.invincible > 0 && Math.floor(this.invincible * 10) % 2 === 0) {
                ctx.globalAlpha = 0.5;
            }
            
            if (this.invincibleStar > 0) {
                ctx.save();
                ctx.shadowColor = '#FFD700';
                ctx.shadowBlur = 15;
            }
            
            ctx.save();
            
            if (!this.facingRight) {
                ctx.translate(sx + this.width, sy);
                ctx.scale(-1, 1);
            } else {
                ctx.translate(sx, sy);
            }
            
            this.drawCharacter(ctx);
            
            ctx.restore();
            
            if (this.shieldActive) {
                ctx.strokeStyle = 'rgba(100, 200, 255, 0.8)';
                ctx.lineWidth = 3;
                ctx.beginPath();
                ctx.arc(sx + this.width/2, sy + this.height/2, this.width, 0, Math.PI * 2);
                ctx.stroke();
                ctx.fillStyle = 'rgba(100, 200, 255, 0.2)';
                ctx.fill();
            }
            
            if (this.invincibleStar > 0) {
                ctx.restore();
            }
            
            ctx.globalAlpha = 1;
        }

        drawCharacter(ctx) {
            const c = this.char.color;
            const c2 = this.char.secondaryColor;
            const w = this.width;
            const h = this.height;
            
            const bounce = this.onGround && Math.abs(this.vx) > 10 ? Math.sin(this.animFrame * Math.PI / 2) * 2 : 0;
            
            ctx.fillStyle = c;
            ctx.fillRect(4, 10 + bounce, 20, 18);
            
            ctx.fillStyle = '#FFE4C4';
            ctx.fillRect(3, 0 + bounce, 22, 14);
            
            ctx.fillStyle = c2;
            ctx.fillRect(2, 0 + bounce, 24, 6);
            
            ctx.fillStyle = '#000';
            ctx.fillRect(14, 6 + bounce, 3, 3);
            
            ctx.fillStyle = '#000';
            ctx.fillRect(18, 9 + bounce, 2, 2);
            
            const legOffset = this.onGround && Math.abs(this.vx) > 10 ? 
                Math.sin(this.animFrame * Math.PI / 2) * 3 : 0;
            
            ctx.fillStyle = c2;
            ctx.fillRect(6, 28 + bounce, 6, 8 - legOffset);
            ctx.fillRect(16, 28 + bounce, 6, 8 + legOffset);
            
            const armSwing = this.onGround && Math.abs(this.vx) > 10 ? 
                Math.sin(this.animFrame * Math.PI / 2) * 3 : 0;
            
            ctx.fillStyle = '#FFE4C4';
            ctx.fillRect(0, 12 + bounce + armSwing, 4, 10);
            ctx.fillRect(24, 12 + bounce - armSwing, 4, 10);
        }
    }

    // ==================== 敌人类 ====================
    class Enemy {
        constructor(x, y, type) {
            this.x = x;
            this.y = y;
            this.type = type;
            this.vx = 0;
            this.vy = 0;
            this.onGround = false;
            this.dead = false;
            this.deathTimer = 0;
            this.animFrame = 0;
            this.animTimer = 0;
            this.direction = -1;
            this.shootTimer = 0;
            this.jumpTimer = 0;
            
            switch(type) {
                case 'walker':
                    this.width = 28;
                    this.height = 28;
                    this.speed = 60;
                    this.health = 1;
                    break;
                case 'jumper':
                    this.width = 26;
                    this.height = 30;
                    this.speed = 80;
                    this.health = 1;
                    break;
                case 'shooter':
                    this.width = 30;
                    this.height = 34;
                    this.speed = 40;
                    this.health = 2;
                    break;
            }
        }

        update(dt) {
            if (this.dead) {
                this.deathTimer += dt;
                return;
            }
            
            this.animTimer += dt;
            if (this.animTimer > 0.15) {
                this.animTimer = 0;
                this.animFrame = (this.animFrame + 1) % 2;
            }
            
            switch(this.type) {
                case 'walker':
                    this.updateWalker(dt);
                    break;
                case 'jumper':
                    this.updateJumper(dt);
                    break;
                case 'shooter':
                    this.updateShooter(dt);
                    break;
            }
            
            this.vy += GRAVITY * dt;
            if (this.vy > MAX_FALL_SPEED) this.vy = MAX_FALL_SPEED;
            
            this.moveAndCollide(dt);
            
            if (this.y > levelHeight + 200) {
                this.dead = true;
            }
        }

        updateWalker(dt) {
            this.vx = this.speed * this.direction;
        }

        updateJumper(dt) {
            this.vx = this.speed * this.direction * 0.5;
            this.jumpTimer -= dt;
            if (this.jumpTimer <= 0 && this.onGround) {
                this.vy = -400;
                this.jumpTimer = 1.5 + Math.random();
                this.onGround = false;
            }
        }

        updateShooter(dt) {
            this.vx = this.speed * this.direction;
            this.shootTimer -= dt;
            
            if (player && !player.dead) {
                const dx = player.x - this.x;
                const dist = Math.abs(dx);
                
                if (dist < 400) {
                    this.direction = dx > 0 ? 1 : -1;
                    this.vx = 0;
                    
                    if (this.shootTimer <= 0) {
                        this.shoot();
                        this.shootTimer = 2;
                    }
                }
            }
        }

        shoot() {
            playSound('shoot');
            const dir = this.direction;
            projectiles.push(new Projectile(
                this.x + this.width/2,
                this.y + this.height/2,
                dir * 250,
                0,
                'enemy',
                1
            ));
        }

        moveAndCollide(dt) {
            this.x += this.vx * dt;
            let turned = false;
            for (let plat of platforms) {
                if (this.intersects(plat)) {
                    if (this.vx > 0) {
                        this.x = plat.x - this.width;
                        this.direction = -1;
                        turned = true;
                    } else if (this.vx < 0) {
                        this.x = plat.x + plat.width;
                        this.direction = 1;
                        turned = true;
                    }
                    this.vx = 0;
                }
            }
            
            if (this.x < 0) { this.x = 0; this.direction = 1; }
            if (this.x + this.width > levelWidth) { this.x = levelWidth - this.width; this.direction = -1; }
            
            this.y += this.vy * dt;
            this.onGround = false;
            for (let plat of platforms) {
                if (this.intersects(plat)) {
                    if (this.vy > 0) {
                        this.y = plat.y - this.height;
                        this.vy = 0;
                        this.onGround = true;
                    } else if (this.vy < 0) {
                        this.y = plat.y + plat.height;
                        this.vy = 0;
                    }
                }
            }
            
            if (this.onGround && !turned && this.type === 'walker') {
                const checkX = this.vx > 0 ? this.x + this.width + 2 : this.x - 2;
                const checkY = this.y + this.height + 5;
                let hasGround = false;
                for (let plat of platforms) {
                    if (checkX >= plat.x && checkX <= plat.x + plat.width &&
                        checkY >= plat.y && checkY <= plat.y + plat.height) {
                        hasGround = true;
                        break;
                    }
                }
                if (!hasGround) {
                    this.direction *= -1;
                }
            }
        }

        intersects(rect) {
            return this.x < rect.x + rect.width &&
                   this.x + this.width > rect.x &&
                   this.y < rect.y + rect.height &&
                   this.y + this.height > rect.y;
        }

        stomp() {
            this.health--;
            if (this.health <= 0) {
                this.dead = true;
                this.deathTimer = 0;
                playSound('stomp');
                for (let i = 0; i < 8; i++) {
                    particles.push(new Particle(
                        this.x + this.width/2,
                        this.y + this.height/2,
                        (Math.random() - 0.5) * 200,
                        -Math.random() * 200 - 50,
                        this.getColor(),
                        0.5
                    ));
                }
                return true;
            }
            return false;
        }

        getColor() {
            switch(this.type) {
                case 'walker': return '#E74C3C';
                case 'jumper': return '#9B59B6';
                case 'shooter': return '#3498DB';
                default: return '#E74C3C';
            }
        }

        draw(ctx, camX, camY) {
            const sx = Math.floor(this.x - camX);
            const sy = Math.floor(this.y - camY);
            
            if (this.dead) {
                ctx.globalAlpha = Math.max(0, 1 - this.deathTimer * 2);
            }
            
            ctx.save();
            
            if (this.direction < 0) {
                ctx.translate(sx + this.width, sy);
                ctx.scale(-1, 1);
            } else {
                ctx.translate(sx, sy);
            }
            
            switch(this.type) {
                case 'walker':
                    this.drawWalker(ctx);
                    break;
                case 'jumper':
                    this.drawJumper(ctx);
                    break;
                case 'shooter':
                    this.drawShooter(ctx);
                    break;
            }
            
            ctx.restore();
            ctx.globalAlpha = 1;
        }

        drawWalker(ctx) {
            ctx.fillStyle = '#E74C3C';
            ctx.fillRect(4, 4, 20, 18);
            
            ctx.fillStyle = '#fff';
            ctx.fillRect(14, 8, 6, 6);
            ctx.fillStyle = '#000';
            ctx.fillRect(16, 10, 3, 3);
            
            const legY = 22 + (this.animFrame * 2);
            ctx.fillStyle = '#C0392B';
            ctx.fillRect(6, legY, 6, 6);
            ctx.fillRect(16, legY, 6, 6);
            
            ctx.fillStyle = '#E74C3C';
            ctx.fillRect(8, 0, 3, 6);
            ctx.fillRect(17, 0, 3, 6);
        }

        drawJumper(ctx) {
            ctx.fillStyle = '#9B59B6';
            ctx.fillRect(3, 6, 20, 18);
            
            ctx.fillStyle = '#8E44AD';
            ctx.beginPath();
            ctx.moveTo(1, 8);
            ctx.lineTo(6, 0);
            ctx.lineTo(11, 8);
            ctx.fill();
            ctx.beginPath();
            ctx.moveTo(15, 8);
            ctx.lineTo(20, 0);
            ctx.lineTo(25, 8);
            ctx.fill();
            
            ctx.fillStyle = '#fff';
            ctx.fillRect(12, 10, 5, 5);
            ctx.fillStyle = '#000';
            ctx.fillRect(14, 12, 2, 2);
            
            ctx.fillStyle = '#8E44AD';
            ctx.fillRect(5, 24, 6, 6);
            ctx.fillRect(15, 24, 6, 6);
        }

        drawShooter(ctx) {
            ctx.fillStyle = '#3498DB';
            ctx.fillRect(5, 8, 20, 20);
            
            ctx.fillStyle = '#2980B9';
            ctx.fillRect(2, 4, 26, 8);
            
            ctx.fillStyle = '#E74C3C';
            ctx.fillRect(10, 6, 4, 4);
            ctx.fillRect(16, 6, 4, 4);
            
            ctx.fillStyle = '#fff';
            ctx.fillRect(10, 14, 4, 4);
            ctx.fillRect(16, 14, 4, 4);
            ctx.fillStyle = '#000';
            ctx.fillRect(12, 15, 2, 3);
            ctx.fillRect(18, 15, 2, 3);
            
            ctx.fillStyle = '#2980B9';
            ctx.fillRect(24, 16, 6, 5);
            
            ctx.fillStyle = '#2C3E50';
            ctx.fillRect(7, 28, 6, 6);
            ctx.fillRect(17, 28, 6, 6);
        }
    }

    // ==================== BOSS类 ====================
    class Boss {
        constructor(x, y) {
            this.x = x;
            this.y = y;
            this.width = 80;
            this.height = 80;
            this.vx = 0;
            this.vy = 0;
            this.onGround = false;
            this.health = 10;
            this.maxHealth = 10;
            this.phase = 1;
            this.dead = false;
            this.deathTimer = 0;
            this.attackTimer = 2;
            this.state = 'idle';
            this.stateTimer = 0;
            this.direction = -1;
            this.animFrame = 0;
            this.animTimer = 0;
            this.hitFlash = 0;
        }

        update(dt) {
            if (this.dead) {
                this.deathTimer += dt;
                this.vy += GRAVITY * dt;
                this.y += this.vy * dt;
                return;
            }
            
            if (this.hitFlash > 0) this.hitFlash -= dt;
            
            this.animTimer += dt;
            if (this.animTimer > 0.15) {
                this.animTimer = 0;
                this.animFrame = (this.animFrame + 1) % 2;
            }
            
            if (player && !player.dead) {
                this.direction = player.x < this.x ? -1 : 1;
            }
            
            if (this.health <= this.maxHealth * 0.66 && this.phase === 1) {
                this.phase = 2;
                this.attackTimer = 1;
            }
            if (this.health <= this.maxHealth * 0.33 && this.phase === 2) {
                this.phase = 3;
                this.attackTimer = 0.8;
            }
            
            this.stateTimer -= dt;
            if (this.stateTimer <= 0) {
                this.chooseAttack();
            }
            
            switch(this.state) {
                case 'idle':
                    this.vx *= 0.9;
                    break;
                case 'charge':
                    this.vx = this.direction * 300 * (this.phase === 3 ? 1.5 : 1);
                    break;
                case 'jump':
                    if (this.onGround) {
                        this.vy = -600;
                        this.vx = this.direction * 200;
                        this.onGround = false;
                    }
                    break;
                case 'shoot':
                    this.vx *= 0.9;
                    this.attackTimer -= dt;
                    if (this.attackTimer <= 0) {
                        this.shootBarrage();
                        this.attackTimer = this.phase === 3 ? 0.3 : 0.5;
                        this.shootCount = (this.shootCount || 0) + 1;
                        if (this.shootCount >= (this.phase === 3 ? 5 : 3)) {
                            this.state = 'idle';
                            this.stateTimer = 1;
                            this.shootCount = 0;
                        }
                    }
                    break;
            }
            
            this.vy += GRAVITY * dt;
            if (this.vy > MAX_FALL_SPEED) this.vy = MAX_FALL_SPEED;
            
            this.moveAndCollide(dt);
        }

        chooseAttack() {
            const attacks = ['shoot', 'jump', 'charge'];
            const attack = attacks[Math.floor(Math.random() * attacks.length)];
            this.state = attack;
            
            switch(attack) {
                case 'idle':
                    this.stateTimer = 1;
                    break;
                case 'charge':
                    this.stateTimer = this.phase === 3 ? 1.5 : 2;
                    break;
                case 'jump':
                    this.stateTimer = 2;
                    break;
                case 'shoot':
                    this.stateTimer = 2;
                    this.shootCount = 0;
                    this.attackTimer = 0.3;
                    break;
            }
        }

        shootBarrage() {
            playSound('shoot');
            const baseAngle = this.direction > 0 ? 0 : Math.PI;
            const spread = this.phase === 3 ? 0.8 : 0.5;
            const count = this.phase >= 2 ? 5 : 3;
            
            for (let i = 0; i < count; i++) {
                const angle = baseAngle + (i - (count-1)/2) * spread;
                const speed = 200;
                projectiles.push(new Projectile(
                    this.x + this.width/2,
                    this.y + this.height/2,
                    Math.cos(angle) * speed,
                    Math.sin(angle) * speed,
                    'enemy',
                    1
                ));
            }
        }

        moveAndCollide(dt) {
            this.x += this.vx * dt;
            for (let plat of platforms) {
                if (this.intersects(plat)) {
                    if (this.vx > 0) {
                        this.x = plat.x - this.width;
                        this.direction = -1;
                    } else if (this.vx < 0) {
                        this.x = plat.x + plat.width;
                        this.direction = 1;
                    }
                    this.vx = 0;
                }
            }
            
            if (this.x < levelWidth * 0.7) this.x = levelWidth * 0.7;
            if (this.x + this.width > levelWidth - 50) this.x = levelWidth - 50 - this.width;
            
            this.y += this.vy * dt;
            this.onGround = false;
            for (let plat of platforms) {
                if (this.intersects(plat)) {
                    if (this.vy > 0) {
                        this.y = plat.y - this.height;
                        this.vy = 0;
                        this.onGround = true;
                        
                        if (this.state === 'jump' && Math.abs(this.vy) < 10) {
                            for (let i = 0; i < 10; i++) {
                                particles.push(new Particle(
                                    this.x + this.width/2,
                                    this.y + this.height,
                                    (Math.random() - 0.5) * 300,
                                    -Math.random() * 100 - 20,
                                    '#E74C3C',
                                    0.5
                                ));
                            }
                        }
                    } else if (this.vy < 0) {
                        this.y = plat.y + plat.height;
                        this.vy = 0;
                    }
                }
            }
        }

        intersects(rect) {
            return this.x < rect.x + rect.width &&
                   this.x + this.width > rect.x &&
                   this.y < rect.y + rect.height &&
                   this.y + this.height > rect.y;
        }

        takeDamage(amount) {
            if (this.dead) return;
            this.health -= amount;
            this.hitFlash = 0.1;
            playSound('hit');
            
            if (this.health <= 0) {
                this.die();
            }
        }

        stomp() {
            this.takeDamage(1);
            return true;
        }

        die() {
            this.dead = true;
            this.vy = -300;
            playSound('victory');
            
            for (let i = 0; i < 30; i++) {
                particles.push(new Particle(
                    this.x + this.width/2,
                    this.y + this.height/2,
                    (Math.random() - 0.5) * 400,
                    (Math.random() - 0.5) * 400,
                    ['#FFD700', '#FF6B6B', '#4ECDC4', '#9B59B6'][Math.floor(Math.random() * 4)],
                    1.5
                ));
            }
            
            setTimeout(() => {
                victory();
            }, 2000);
        }

        draw(ctx, camX, camY) {
            const sx = Math.floor(this.x - camX);
            const sy = Math.floor(this.y - camY);
            
            if (this.dead) {
                ctx.globalAlpha = Math.max(0, 1 - this.deathTimer);
            }
            
            if (this.hitFlash > 0) {
                ctx.fillStyle = '#fff';
            }
            
            ctx.save();
            
            if (this.direction < 0) {
                ctx.translate(sx + this.width, sy);
                ctx.scale(-1, 1);
            } else {
                ctx.translate(sx, sy);
            }
            
            this.drawBoss(ctx);
            
            ctx.restore();
            ctx.globalAlpha = 1;
        }

        drawBoss(ctx) {
            const w = this.width;
            const h = this.height;
            
            let bodyColor = '#C0392B';
            let darkColor = '#922B21';
            if (this.phase === 2) {
                bodyColor = '#8E44AD';
                darkColor = '#6C3483';
            } else if (this.phase === 3) {
                bodyColor = '#E74C3C';
                darkColor = '#C0392B';
            }
            
            if (this.hitFlash > 0) {
                bodyColor = '#fff';
                darkColor = '#ccc';
            }
            
            ctx.fillStyle = bodyColor;
            ctx.fillRect(10, 20, 60, 50);
            
            ctx.fillStyle = darkColor;
            ctx.fillRect(8, 0, 64, 30);
            
            ctx.fillStyle = '#FFD700';
            ctx.beginPath();
            ctx.moveTo(12, 2);
            ctx.lineTo(20, -8);
            ctx.lineTo(28, 2);
            ctx.fill();
            ctx.beginPath();
            ctx.moveTo(52, 2);
            ctx.lineTo(60, -8);
            ctx.lineTo(68, 2);
            ctx.fill();
            
            ctx.fillStyle = '#fff';
            ctx.fillRect(22, 10, 12, 12);
            ctx.fillRect(46, 10, 12, 12);
            
            ctx.fillStyle = '#E74C3C';
            ctx.fillRect(28, 14, 5, 6);
            ctx.fillRect(48, 14, 5, 6);
            
            ctx.fillStyle = '#000';
            ctx.fillRect(30, 20, 20, 4);
            
            ctx.fillStyle = bodyColor;
            ctx.fillRect(0, 30, 12, 25);
            ctx.fillRect(68, 30, 12, 25);
            
            const legOffset = Math.abs(this.vx) > 10 ? this.animFrame * 4 : 0;
            ctx.fillStyle = darkColor;
            ctx.fillRect(15, 66, 18, 14 - legOffset);
            ctx.fillRect(47, 66, 18, 14 + legOffset);
        }
    }

    // ==================== 投射物类 ====================
    class Projectile {
        constructor(x, y, vx, vy, owner, damage) {
            this.x = x;
            this.y = y;
            this.vx = vx;
            this.vy = vy;
            this.owner = owner;
            this.damage = damage;
            this.width = 12;
            this.height = 12;
            this.dead = false;
            this.life = 3;
        }

        update(dt) {
            this.x += this.vx * dt;
            this.y += this.vy * dt;
            this.life -= dt;
            
            if (this.life <= 0) this.dead = true;
            if (this.x < -50 || this.x > levelWidth + 50) this.dead = true;
            if (this.y < -50 || this.y > levelHeight + 50) this.dead = true;
            
            for (let plat of platforms) {
                if (this.intersects(plat)) {
                    this.dead = true;
                    for (let i = 0; i < 3; i++) {
                        particles.push(new Particle(
                            this.x, this.y,
                            (Math.random() - 0.5) * 100,
                            (Math.random() - 0.5) * 100,
                            this.owner === 'player' ? '#9B59B6' : '#E74C3C',
                            0.2
                        ));
                    }
                    break;
                }
            }
        }

        intersects(rect) {
            return this.x - this.width/2 < rect.x + rect.width &&
                   this.x + this.width/2 > rect.x &&
                   this.y - this.height/2 < rect.y + rect.height &&
                   this.y + this.height/2 > rect.y;
        }

        draw(ctx, camX, camY) {
            const sx = Math.floor(this.x - camX);
            const sy = Math.floor(this.y - camY);
            
            ctx.save();
            ctx.shadowColor = this.owner === 'player' ? '#9B59B6' : '#E74C3C';
            ctx.shadowBlur = 10;
            
            ctx.fillStyle = this.owner === 'player' ? '#9B59B6' : '#E74C3C';
            ctx.beginPath();
            ctx.arc(sx, sy, this.width/2, 0, Math.PI * 2);
            ctx.fill();
            
            ctx.fillStyle = '#fff';
            ctx.beginPath();
            ctx.arc(sx - 2, sy - 2, this.width/4, 0, Math.PI * 2);
            ctx.fill();
            
            ctx.restore();
        }
    }

    // ==================== 道具类 ====================
    class Item {
        constructor(x, y, type) {
            this.x = x;
            this.y = y;
            this.type = type;
            this.width = 24;
            this.height = 24;
            this.vx = 0;
            this.vy = -200;
            this.onGround = false;
            this.dead = false;
            this.floatTimer = 0;
            this.baseY = y;
            
            switch(type) {
                case 'coin':
                    this.value = 1;
                    break;
                case 'health':
                    break;
                case 'star':
                    break;
                case 'speed':
                    break;
                case 'cdreset':
                    break;
            }
        }

        update(dt) {
            this.floatTimer += dt;
            
            if (!this.onGround) {
                this.vy += GRAVITY * 0.5 * dt;
                this.y += this.vy * dt;
                
                for (let plat of platforms) {
                    if (this.intersects(plat) && this.vy > 0) {
                        this.y = plat.y - this.height;
                        this.vy = 0;
                        this.onGround = true;
                        this.baseY = this.y;
                        break;
                    }
                }
            } else {
                this.y = this.baseY + Math.sin(this.floatTimer * 3) * 3;
            }
            
            if (this.y > levelHeight + 200) this.dead = true;
        }

        intersects(rect) {
            return this.x < rect.x + rect.width &&
                   this.x + this.width > rect.x &&
                   this.y < rect.y + rect.height &&
                   this.y + this.height > rect.y;
        }

        collect(player) {
            playSound('powerup');
            switch(this.type) {
                case 'health':
                    player.health = Math.min(player.maxHealth, player.health + 1);
                    break;
                case 'star':
                    player.invincibleStar = 8;
                    break;
                case 'speed':
                    player.speedBoost = 10;
                    break;
                case 'cdreset':
                    player.skillCooldown = 0;
                    player.specialCooldown = 0;
                    break;
                case 'coin':
                    coins += this.value;
                    updateHUD();
                    break;
            }
            
            for (let i = 0; i < 8; i++) {
                particles.push(new Particle(
                    this.x + this.width/2,
                    this.y + this.height/2,
                    (Math.random() - 0.5) * 150,
                    -Math.random() * 150 - 50,
                    this.getColor(),
                    0.5
                ));
            }
            
            this.dead = true;
        }

        getColor() {
            switch(this.type) {
                case 'health': return '#FF6B6B';
                case 'star': return '#FFD700';
                case 'speed': return '#4ECDC4';
                case 'cdreset': return '#9B59B6';
                case 'coin': return '#FFD700';
                default: return '#fff';
            }
        }

        draw(ctx, camX, camY) {
            const sx = Math.floor(this.x - camX);
            const sy = Math.floor(this.y - camY);
            
            ctx.save();
            
            switch(this.type) {
                case 'health':
                    ctx.fillStyle = '#FF6B6B';
                    ctx.beginPath();
                    ctx.moveTo(sx + 12, sy + 20);
                    ctx.bezierCurveTo(sx + 0, sy + 12, sx + 0, sy + 4, sx + 12, sy + 8);
                    ctx.bezierCurveTo(sx + 24, sy + 4, sx + 24, sy + 12, sx + 12, sy + 20);
                    ctx.fill();
                    break;
                case 'star':
                    ctx.fillStyle = '#FFD700';
                    ctx.shadowColor = '#FFD700';
                    ctx.shadowBlur = 10;
                    this.drawStar(ctx, sx + 12, sy + 12, 5, 10, 5);
                    break;
                case 'speed':
                    ctx.fillStyle = '#4ECDC4';
                    ctx.beginPath();
                    ctx.moveTo(sx + 4, sy + 4);
                    ctx.lineTo(sx + 16, sy + 12);
                    ctx.lineTo(sx + 10, sy + 12);
                    ctx.lineTo(sx + 20, sy + 20);
                    ctx.lineTo(sx + 8, sy + 14);
                    ctx.lineTo(sx + 12, sy + 14);
                    ctx.lineTo(sx + 4, sy + 4);
                    ctx.fill();
                    break;
                case 'cdreset':
                    ctx.fillStyle = '#9B59B6';
                    ctx.beginPath();
                    ctx.arc(sx + 12, sy + 12, 10, 0, Math.PI * 2);
                    ctx.fill();
                    ctx.fillStyle = '#fff';
                    ctx.font = 'bold 14px sans-serif';
                    ctx.textAlign = 'center';
                    ctx.textBaseline = 'middle';
                    ctx.fillText('↻', sx + 12, sy + 12);
                    break;
            }
            
            ctx.restore();
        }

        drawStar(ctx, cx, cy, spikes, outerRadius, innerRadius) {
            let rot = Math.PI / 2 * 3;
            let x = cx;
            let y = cy;
            const step = Math.PI / spikes;
            
            ctx.beginPath();
            ctx.moveTo(cx, cy - outerRadius);
            
            for (let i = 0; i < spikes; i++) {
                x = cx + Math.cos(rot) * outerRadius;
                y = cy + Math.sin(rot) * outerRadius;
                ctx.lineTo(x, y);
                rot += step;
                
                x = cx + Math.cos(rot) * innerRadius;
                y = cy + Math.sin(rot) * innerRadius;
                ctx.lineTo(x, y);
                rot += step;
            }
            
            ctx.lineTo(cx, cy - outerRadius);
            ctx.closePath();
            ctx.fill();
        }
    }

    // ==================== 金币类 ====================
    class Coin {
        constructor(x, y) {
            this.x = x;
            this.y = y;
            this.width = 20;
            this.height = 20;
            this.dead = false;
            this.animTimer = Math.random() * Math.PI * 2;
            this.baseY = y;
        }

        update(dt) {
            this.animTimer += dt * 3;
            this.y = this.baseY + Math.sin(this.animTimer) * 3;
        }

        collect() {
            coins++;
            playSound('coin');
            this.dead = true;
            updateHUD();
            
            for (let i = 0; i < 5; i++) {
                particles.push(new Particle(
                    this.x + this.width/2,
                    this.y + this.height/2,
                    (Math.random() - 0.5) * 100,
                    -Math.random() * 100 - 30,
                    '#FFD700',
                    0.3
                ));
            }
        }

        intersects(rect) {
            return this.x < rect.x + rect.width &&
                   this.x + this.width > rect.x &&
                   this.y < rect.y + rect.height &&
                   this.y + this.height > rect.y;
        }

        draw(ctx, camX, camY) {
            const sx = Math.floor(this.x - camX);
            const sy = Math.floor(this.y - camY);
            const scale = Math.abs(Math.cos(this.animTimer));
            
            ctx.save();
            ctx.shadowColor = '#FFD700';
            ctx.shadowBlur = 8;
            
            ctx.fillStyle = '#FFD700';
            ctx.beginPath();
            ctx.ellipse(sx + 10, sy + 10, 10 * scale + 2, 10, 0, 0, Math.PI * 2);
            ctx.fill();
            
            ctx.fillStyle = '#FFA500';
            ctx.beginPath();
            ctx.ellipse(sx + 10, sy + 10, 6 * scale + 1, 6, 0, 0, Math.PI * 2);
            ctx.fill();
            
            ctx.restore();
        }
    }

    // ==================== 粒子类 ====================
    class Particle {
        constructor(x, y, vx, vy, color, life) {
            this.x = x;
            this.y = y;
            this.vx = vx;
            this.vy = vy;
            this.color = color;
            this.life = life;
            this.maxLife = life;
            this.size = 4 + Math.random() * 4;
        }

        update(dt) {
            this.x += this.vx * dt;
            this.y += this.vy * dt;
            this.vy += GRAVITY * 0.3 * dt;
            this.life -= dt;
        }

        draw(ctx, camX, camY) {
            const alpha = this.life / this.maxLife;
            ctx.globalAlpha = alpha;
            ctx.fillStyle = this.color;
            ctx.fillRect(
                Math.floor(this.x - camX - this.size/2),
                Math.floor(this.y - camY - this.size/2),
                this.size,
                this.size
            );
            ctx.globalAlpha = 1;
        }
    }

    // ==================== 关卡生成 ====================
    function generateLevel(levelNum) {
        platforms = [];
        enemies = [];
        coinsList = [];
        items = [];
        projectiles = [];
        particles = [];
        flags = [];
        decorations = [];
        boss = null;
        
        const groundTiles = 100 + levelNum * 30;
        levelWidth = groundTiles * TILE_SIZE;
        levelHeight = viewHeight;
        
        switch(levelNum) {
            case 0:
                generateLevel1();
                break;
            case 1:
                generateLevel2();
                break;
            case 2:
                generateLevel3();
                break;
        }
    }

    function generateLevel1() {
        const levelName = '青青草原';
        levelWidth = 120 * TILE_SIZE;
        
        const groundY = viewHeight - TILE_SIZE * 2;
        
        for (let x = 0; x < levelWidth; x += TILE_SIZE) {
            if (x > 600 && x < 680) continue;
            if (x > 1100 && x < 1180) continue;
            if (x > 1700 && x < 1800) continue;
            platforms.push({
                x: x, y: groundY, width: TILE_SIZE, height: TILE_SIZE * 2,
                type: 'ground', color: '#8B4513', topColor: '#228B22'
            });
        }
        
        addPlatform(150, groundY - 100, 3, 'grass');
        addPlatform(250, groundY - 160, 2, 'grass');
        addPlatform(350, groundY - 120, 4, 'grass');
        addPlatform(550, groundY - 140, 3, 'grass');
        addPlatform(700, groundY - 100, 2, 'grass');
        addPlatform(800, groundY - 180, 3, 'grass');
        addPlatform(950, groundY - 120, 4, 'grass');
        addPlatform(1100, groundY - 160, 3, 'grass');
        addPlatform(1250, groundY - 100, 2, 'grass');
        addPlatform(1400, groundY - 200, 4, 'grass');
        addPlatform(1600, groundY - 140, 3, 'grass');
        addPlatform(1800, groundY - 180, 2, 'grass');
        addPlatform(2000, groundY - 120, 4, 'grass');
        addPlatform(2200, groundY - 160, 3, 'grass');
        addPlatform(2400, groundY - 200, 3, 'grass');
        addPlatform(2600, groundY - 140, 4, 'grass');
        addPlatform(2800, groundY - 100, 3, 'grass');
        addPlatform(3000, groundY - 180, 3, 'grass');
        addPlatform(3200, groundY - 120, 4, 'grass');
        addPlatform(3400, groundY - 160, 3, 'grass');
        
        addBrick(200, groundY - 160, 'coin');
        addBrick(400, groundY - 200, 'coin');
        addBrick(600, groundY - 180, null);
        addBrick(650, groundY - 180, 'health');
        addBrick(700, groundY - 180, null);
        addBrick(1000, groundY - 220, 'star');
        addBrick(1500, groundY - 240, 'coin');
        addBrick(1550, groundY - 240, 'coin');
        addBrick(1600, groundY - 240, 'speed');
        addBrick(2100, groundY - 200, 'coin');
        addBrick(2500, groundY - 260, 'cdreset');
        addBrick(2900, groundY - 220, 'health');
        addBrick(3300, groundY - 200, 'star');
        
        for (let i = 0; i < 30; i++) {
            const x = 100 + i * 120 + Math.random() * 40;
            const y = groundY - 40 - Math.random() * 100;
            coinsList.push(new Coin(x, y));
        }
        
        for (let i = 0; i < 5; i++) {
            enemies.push(new Enemy(300 + i * 200, groundY - 28, 'walker'));
        }
        enemies.push(new Enemy(800, groundY - 30, 'jumper'));
        enemies.push(new Enemy(1300, groundY - 28, 'walker'));
        enemies.push(new Enemy(1500, groundY - 30, 'jumper'));
        enemies.push(new Enemy(1800, groundY - 34, 'shooter'));
        enemies.push(new Enemy(2200, groundY - 28, 'walker'));
        enemies.push(new Enemy(2400, groundY - 28, 'walker'));
        enemies.push(new Enemy(2700, groundY - 34, 'shooter'));
        enemies.push(new Enemy(3000, groundY - 30, 'jumper'));
        enemies.push(new Enemy(3200, groundY - 28, 'walker'));
        enemies.push(new Enemy(3400, groundY - 34, 'shooter'));
        
        for (let i = 0; i < 15; i++) {
            decorations.push({
                type: 'cloud',
                x: i * 250 + Math.random() * 100,
                y: 50 + Math.random() * 80,
                size: 1 + Math.random() * 0.5
            });
        }
        for (let i = 0; i < 10; i++) {
            decorations.push({
                type: 'hill',
                x: i * 350 + Math.random() * 100,
                y: groundY - 10,
                size: 0.8 + Math.random() * 0.5
            });
        }
        for (let i = 0; i < 8; i++) {
            decorations.push({
                type: 'tree',
                x: i * 400 + 200 + Math.random() * 100,
                y: groundY,
                size: 0.8 + Math.random() * 0.4
            });
        }
        
        flags.push({
            x: levelWidth - 100,
            y: groundY - 150,
            width: 8,
            height: 150
        });
    }

    function generateLevel2() {
        const levelName = '洞穴探险';
        levelWidth = 130 * TILE_SIZE;
        
        const groundY = viewHeight - TILE_SIZE * 2;
        
        for (let x = 0; x < levelWidth; x += TILE_SIZE) {
            if (x > 300 && x < 400) continue;
            if (x > 600 && x < 700) continue;
            if (x > 1000 && x < 1100) continue;
            if (x > 1500 && x < 1600) continue;
            if (x > 2000 && x < 2100) continue;
            if (x > 2500 && x < 2650) continue;
            if (x > 3000 && x < 3100) continue;
            platforms.push({
                x: x, y: groundY, width: TILE_SIZE, height: TILE_SIZE * 2,
                type: 'stone', color: '#5D4E37', topColor: '#6B5B45'
            });
        }
        
        for (let y = 0; y < 100; y += TILE_SIZE) {
            platforms.push({
                x: -TILE_SIZE, y: y, width: TILE_SIZE * 2, height: TILE_SIZE,
                type: 'stone', color: '#5D4E37', topColor: '#6B5B45'
            });
        }
        
        addPlatform(200, groundY - 100, 3, 'stone');
        addPlatform(350, groundY - 160, 2, 'stone');
        addPlatform(450, groundY - 120, 3, 'stone');
        addPlatform(650, groundY - 180, 4, 'stone');
        addPlatform(850, groundY - 140, 3, 'stone');
        addPlatform(1050, groundY - 200, 3, 'stone');
        addPlatform(1200, groundY - 100, 2, 'stone');
        addPlatform(1350, groundY - 160, 4, 'stone');
        addPlatform(1550, groundY - 120, 3, 'stone');
        addPlatform(1700, groundY - 200, 3, 'stone');
        addPlatform(1900, groundY - 150, 4, 'stone');
        addPlatform(2150, groundY - 180, 3, 'stone');
        addPlatform(2350, groundY - 120, 4, 'stone');
        addPlatform(2600, groundY - 200, 3, 'stone');
        addPlatform(2800, groundY - 140, 3, 'stone');
        addPlatform(3000, groundY - 180, 4, 'stone');
        addPlatform(3200, groundY - 100, 3, 'stone');
        addPlatform(3400, groundY - 160, 3, 'stone');
        addPlatform(3600, groundY - 200, 4, 'stone');
        
        addBrick(300, groundY - 180, 'coin');
        addBrick(500, groundY - 220, 'health');
        addBrick(800, groundY - 200, 'coin');
        addBrick(900, groundY - 200, 'coin');
        addBrick(1100, groundY - 260, 'star');
        addBrick(1400, groundY - 220, 'coin');
        addBrick(1600, groundY - 200, 'speed');
        addBrick(1800, groundY - 260, 'cdreset');
        addBrick(2000, groundY - 240, 'coin');
        addBrick(2300, groundY - 200, 'health');
        addBrick(2700, groundY - 260, 'coin');
        addBrick(2900, groundY - 240, 'star');
        addBrick(3100, groundY - 220, 'coin');
        addBrick(3500, groundY - 260, 'cdreset');
        
        for (let i = 0; i < 35; i++) {
            const x = 100 + i * 100 + Math.random() * 30;
            const y = groundY - 50 - Math.random() * 120;
            coinsList.push(new Coin(x, y));
        }
        
        for (let i = 0; i < 6; i++) {
            enemies.push(new Enemy(250 + i * 250, groundY - 28, 'walker'));
        }
        enemies.push(new Enemy(500, groundY - 30, 'jumper'));
        enemies.push(new Enemy(700, groundY - 30, 'jumper'));
        enemies.push(new Enemy(1100, groundY - 34, 'shooter'));
        enemies.push(new Enemy(1400, groundY - 28, 'walker'));
        enemies.push(new Enemy(1600, groundY - 30, 'jumper'));
        enemies.push(new Enemy(1900, groundY - 34, 'shooter'));
        enemies.push(new Enemy(2100, groundY - 34, 'shooter'));
        enemies.push(new Enemy(2400, groundY - 28, 'walker'));
        enemies.push(new Enemy(2600, groundY - 30, 'jumper'));
        enemies.push(new Enemy(2800, groundY - 30, 'jumper'));
        enemies.push(new Enemy(3100, groundY - 34, 'shooter'));
        enemies.push(new Enemy(3300, groundY - 28, 'walker'));
        enemies.push(new Enemy(3500, groundY - 34, 'shooter'));
        
        for (let i = 0; i < 12; i++) {
            decorations.push({
                type: 'stalactite',
                x: i * 300 + Math.random() * 100,
                y: 0,
                size: 0.8 + Math.random() * 0.6
            });
        }
        for (let i = 0; i < 15; i++) {
            decorations.push({
                type: 'glowstone',
                x: i * 250 + Math.random() * 80,
                y: 100 + Math.random() * 150,
                size: 0.6 + Math.random() * 0.4
            });
        }
        
        flags.push({
            x: levelWidth - 100,
            y: groundY - 150,
            width: 8,
            height: 150
        });
    }

    function generateLevel3() {
        const levelName = '天空城堡';
        levelWidth = 140 * TILE_SIZE;
        
        const groundY = viewHeight - TILE_SIZE * 2;
        
        platforms.push({
            x: 0, y: groundY, width: 200, height: TILE_SIZE * 2,
            type: 'cloud', color: '#E8E8E8', topColor: '#FFFFFF'
        });
        
        addCloudPlatform(250, groundY - 50, 3);
        addCloudPlatform(400, groundY - 100, 2);
        addCloudPlatform(550, groundY - 150, 3);
        addCloudPlatform(700, groundY - 100, 2);
        addCloudPlatform(850, groundY - 200, 4);
        addCloudPlatform(1050, groundY - 150, 3);
        addCloudPlatform(1200, groundY - 220, 2);
        addCloudPlatform(1350, groundY - 180, 3);
        addCloudPlatform(1500, groundY - 100, 4);
        addCloudPlatform(1700, groundY - 200, 3);
        addCloudPlatform(1850, groundY - 150, 2);
        addCloudPlatform(2000, groundY - 250, 3);
        addCloudPlatform(2200, groundY - 180, 4);
        addCloudPlatform(2400, groundY - 120, 3);
        addCloudPlatform(2600, groundY - 220, 2);
        addCloudPlatform(2800, groundY - 160, 3);
        addCloudPlatform(3000, groundY - 200, 4);
        addCloudPlatform(3200, groundY - 140, 3);
        addCloudPlatform(3400, groundY - 180, 3);
        
        addMovingPlatform(900, groundY - 120, 2, 'horizontal', 150);
        addMovingPlatform(1600, groundY - 180, 2, 'vertical', 100);
        addMovingPlatform(2300, groundY - 150, 2, 'horizontal', 200);
        addMovingPlatform(2900, groundY - 100, 2, 'vertical', 120);
        addMovingPlatform(3500, groundY - 200, 2, 'horizontal', 180);
        
        platforms.push({
            x: levelWidth - 400, y: groundY, width: 400, height: TILE_SIZE * 2,
            type: 'castle', color: '#8B7355', topColor: '#A08060'
        });
        
        addBrick(350, groundY - 150, 'coin');
        addBrick(600, groundY - 200, 'health');
        addBrick(900, groundY - 260, 'star');
        addBrick(1150, groundY - 200, 'coin');
        addBrick(1400, groundY - 250, 'speed');
        addBrick(1750, groundY - 260, 'coin');
        addBrick(1900, groundY - 300, 'cdreset');
        addBrick(2100, groundY - 300, 'health');
        addBrick(2350, groundY - 230, 'coin');
        addBrick(2650, groundY - 270, 'star');
        addBrick(2850, groundY - 210, 'coin');
        addBrick(3100, groundY - 250, 'speed');
        addBrick(3350, groundY - 230, 'health');
        
        for (let i = 0; i < 40; i++) {
            const x = 150 + i * 90 + Math.random() * 20;
            const y = groundY - 80 - Math.random() * 150;
            coinsList.push(new Coin(x, y));
        }
        
        for (let i = 0; i < 5; i++) {
            enemies.push(new Enemy(300 + i * 300, groundY - 78, 'walker'));
        }
        enemies.push(new Enemy(500, groundY - 130, 'jumper'));
        enemies.push(new Enemy(800, groundY - 130, 'jumper'));
        enemies.push(new Enemy(1100, groundY - 184, 'shooter'));
        enemies.push(new Enemy(1300, groundY - 210, 'walker'));
        enemies.push(new Enemy(1550, groundY - 130, 'jumper'));
        enemies.push(new Enemy(1800, groundY - 184, 'shooter'));
        enemies.push(new Enemy(2050, groundY - 280, 'walker'));
        enemies.push(new Enemy(2250, groundY - 210, 'jumper'));
        enemies.push(new Enemy(2450, groundY - 150, 'shooter'));
        enemies.push(new Enemy(2700, groundY - 250, 'jumper'));
        enemies.push(new Enemy(2950, groundY - 190, 'walker'));
        enemies.push(new Enemy(3150, groundY - 230, 'shooter'));
        enemies.push(new Enemy(3300, groundY - 170, 'jumper'));
        
        boss = new Boss(levelWidth - 250, groundY - 80);
        
        for (let i = 0; i < 20; i++) {
            decorations.push({
                type: 'cloud_bg',
                x: i * 200 + Math.random() * 100,
                y: 30 + Math.random() * 60,
                size: 1 + Math.random() * 0.5
            });
        }
        for (let i = 0; i < 8; i++) {
            decorations.push({
                type: 'castle_tower',
                x: levelWidth - 380 + i * 50,
                y: groundY - 100 - Math.random() * 50,
                size: 0.8 + Math.random() * 0.4
            });
        }
    }

    function addPlatform(x, y, widthTiles, type) {
        const colors = {
            grass: { color: '#8B4513', topColor: '#228B22' },
            stone: { color: '#5D4E37', topColor: '#6B5B45' },
            cloud: { color: '#E8E8E8', topColor: '#FFFFFF' }
        };
        const c = colors[type] || colors.grass;
        platforms.push({
            x: x, y: y, width: widthTiles * TILE_SIZE, height: TILE_SIZE,
            type: type, color: c.color, topColor: c.topColor
        });
    }

    function addCloudPlatform(x, y, widthTiles) {
        platforms.push({
            x: x, y: y, width: widthTiles * TILE_SIZE, height: TILE_SIZE * 0.8,
            type: 'cloud', color: '#E8E8E8', topColor: '#FFFFFF'
        });
    }

    function addMovingPlatform(x, y, widthTiles, direction, range) {
        platforms.push({
            x: x, y: y, width: widthTiles * TILE_SIZE, height: TILE_SIZE * 0.8,
            type: 'moving', color: '#DDA0DD', topColor: '#E6E6FA',
            startX: x, startY: y,
            direction: direction, range: range, speed: 80, phase: Math.random() * Math.PI * 2
        });
    }

    function addBrick(x, y, itemType) {
        platforms.push({
            x: x, y: y, width: TILE_SIZE, height: TILE_SIZE,
            type: 'brick', color: '#CD853F', topColor: '#DEB887',
            hittable: true, hit: false, item: itemType
        });
    }

    // ==================== 游戏循环 ====================
    function gameLoop(timestamp) {
        if (!lastTime) lastTime = timestamp;
        deltaTime = Math.min((timestamp - lastTime) / 1000, 1/30);
        lastTime = timestamp;
        
        update(deltaTime);
        render();
        
        input.jumpPressed = false;
        input.skillPressed = false;
        input.specialPressed = false;
        
        requestAnimationFrame(gameLoop);
    }

    function update(dt) {
        switch(gameState) {
            case GAME_STATE.PLAYING:
                updateGame(dt);
                break;
        }
    }

    function updateGame(dt) {
        if (!player || player.dead) return;
        
        player.update(dt);
        
        for (let plat of platforms) {
            if (plat.type === 'moving') {
                plat.phase += dt;
                if (plat.direction === 'horizontal') {
                    plat.x = plat.startX + Math.sin(plat.phase) * plat.range;
                } else {
                    plat.y = plat.startY + Math.sin(plat.phase) * plat.range;
                }
            }
        }
        
        for (let enemy of enemies) {
            enemy.update(dt);
        }
        
        if (boss) {
            boss.update(dt);
        }
        
        for (let coin of coinsList) {
            coin.update(dt);
        }
        
        for (let item of items) {
            item.update(dt);
        }
        
        for (let proj of projectiles) {
            proj.update(dt);
        }
        
        for (let particle of particles) {
            particle.update(dt);
        }
        
        checkCollisions();
        updateCamera();
        cleanupEntities();
        updateHUD();
    }

    function checkCollisions() {
        if (!player || player.dead) return;
        
        for (let coin of coinsList) {
            if (!coin.dead && coin.intersects(player)) {
                coin.collect();
            }
        }
        
        for (let item of items) {
            if (!item.dead && item.intersects(player)) {
                item.collect(player);
            }
        }
        
        for (let enemy of enemies) {
            if (enemy.dead) continue;
            if (player.intersects(enemy)) {
                const playerBottom = player.y + player.height;
                const enemyTop = enemy.y;
                
                if (player.vy > 0 && playerBottom - enemy.vy < 20 && playerBottom - 10 < enemyTop + enemy.height/2) {
                    if (enemy.stomp()) {
                        player.vy = -400;
                    }
                } else if (player.invincibleStar > 0) {
                    enemy.stomp();
                } else {
                    const direction = player.x < enemy.x ? -1 : 1;
                    player.takeDamage(direction);
                }
            }
        }
        
        if (boss && !boss.dead) {
            if (player.intersects(boss)) {
                const playerBottom = player.y + player.height;
                const bossTop = boss.y;
                
                if (player.vy > 0 && playerBottom - boss.y < 30 && playerBottom - 10 < bossTop + boss.height/3) {
                    boss.stomp();
                    player.vy = -500;
                } else if (player.invincibleStar > 0) {
                    boss.takeDamage(1);
                } else {
                    const direction = player.x < boss.x ? -1 : 1;
                    player.takeDamage(direction);
                }
            }
        }
        
        for (let proj of projectiles) {
            if (proj.dead) continue;
            
            if (proj.owner === 'player') {
                for (let enemy of enemies) {
                    if (!enemy.dead && proj.intersects(enemy)) {
                        enemy.health -= proj.damage;
                        if (enemy.health <= 0) {
                            enemy.stomp();
                        } else {
                            playSound('hit');
                        }
                        proj.dead = true;
                        break;
                    }
                }
                if (boss && !boss.dead && proj.intersects(boss)) {
                    boss.takeDamage(proj.damage);
                    proj.dead = true;
                }
            }
            
            if (proj.owner === 'enemy' && !player.dead) {
                if (proj.intersects(player)) {
                    if (!player.shieldActive && player.invincible <= 0 && player.invincibleStar <= 0) {
                        player.takeDamage(proj.vx > 0 ? 1 : -1);
                    } else if (player.shieldActive) {
                        player.takeDamage(0);
                    }
                    proj.dead = true;
                }
            }
        }
        
        for (let flag of flags) {
            if (player.x + player.width > flag.x &&
                player.x < flag.x + flag.width &&
                player.y + player.height > flag.y) {
                levelComplete();
            }
        }
    }

    function updateCamera() {
        if (!player) return;
        
        const targetX = player.x + player.width/2 - viewWidth/2;
        camera.x += (targetX - camera.x) * 0.1;
        camera.x = Math.max(0, Math.min(levelWidth - viewWidth, camera.x));
        camera.y = 0;
    }

    function cleanupEntities() {
        enemies = enemies.filter(e => !e.dead || e.deathTimer < 0.5);
        coinsList = coinsList.filter(c => !c.dead);
        items = items.filter(i => !i.dead);
        projectiles = projectiles.filter(p => !p.dead);
        particles = particles.filter(p => p.life > 0);
    }

    // ==================== 渲染 ====================
    function render() {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        
        switch(gameState) {
            case GAME_STATE.MENU:
                drawMenu();
                break;
            case GAME_STATE.CHARACTER_SELECT:
                drawCharacterSelect();
                break;
            case GAME_STATE.LEVEL_SELECT:
                drawLevelSelect();
                break;
            case GAME_STATE.INSTRUCTIONS:
                drawInstructions();
                break;
            case GAME_STATE.SETTINGS:
                drawSettings();
                break;
            case GAME_STATE.PLAYING:
            case GAME_STATE.PAUSED:
            case GAME_STATE.GAME_OVER:
            case GAME_STATE.LEVEL_COMPLETE:
            case GAME_STATE.VICTORY:
                drawGame();
                break;
        }
    }

    function drawGame() {
        drawBackground();
        drawDecorations();
        drawPlatforms();
        drawFlags();
        drawCoins();
        drawItems();
        drawEnemies();
        if (boss) boss.draw(ctx, camera.x, camera.y);
        drawProjectiles();
        if (player) player.draw(ctx, camera.x, camera.y);
        drawParticles();
        
        if (boss && !boss.dead) {
            drawBossHealthBar();
        }
    }

    function drawBackground() {
        let gradient;
        if (currentLevel === 0) {
            gradient = ctx.createLinearGradient(0, 0, 0, viewHeight);
            gradient.addColorStop(0, '#87CEEB');
            gradient.addColorStop(0.6, '#98D8C8');
            gradient.addColorStop(1, '#90EE90');
        } else if (currentLevel === 1) {
            gradient = ctx.createLinearGradient(0, 0, 0, viewHeight);
            gradient.addColorStop(0, '#2C1810');
            gradient.addColorStop(0.5, '#3D2317');
            gradient.addColorStop(1, '#4A2C1A');
        } else {
            gradient = ctx.createLinearGradient(0, 0, 0, viewHeight);
            gradient.addColorStop(0, '#1a1a3e');
            gradient.addColorStop(0.5, '#4a3f8a');
            gradient.addColorStop(1, '#7B68EE');
        }
        ctx.fillStyle = gradient;
        ctx.fillRect(0, 0, viewWidth, viewHeight);
        
        if (currentLevel === 2) {
            ctx.fillStyle = '#fff';
            for (let i = 0; i < 50; i++) {
                const x = (i * 137 + camera.x * 0.1) % viewWidth;
                const y = (i * 83) % (viewHeight * 0.5);
                const size = 1 + (i % 3);
                ctx.fillRect(Math.floor(x), Math.floor(y), size, size);
            }
        }
    }

    function drawDecorations() {
        for (let dec of decorations) {
            const sx = Math.floor(dec.x - camera.x * 0.5);
            const sy = Math.floor(dec.y);
            const s = dec.size;
            
            switch(dec.type) {
                case 'cloud':
                case 'cloud_bg':
                    ctx.fillStyle = 'rgba(255,255,255,0.8)';
                    ctx.beginPath();
                    ctx.arc(sx, sy, 20 * s, 0, Math.PI * 2);
                    ctx.arc(sx + 25 * s, sy - 8 * s, 25 * s, 0, Math.PI * 2);
                    ctx.arc(sx + 50 * s, sy, 20 * s, 0, Math.PI * 2);
                    ctx.arc(sx + 25 * s, sy + 5 * s, 22 * s, 0, Math.PI * 2);
                    ctx.fill();
                    break;
                case 'hill':
                    ctx.fillStyle = '#2E8B57';
                    ctx.beginPath();
                    ctx.moveTo(sx - 60 * s, sy);
                    ctx.quadraticCurveTo(sx, sy - 50 * s, sx + 60 * s, sy);
                    ctx.fill();
                    break;
                case 'tree':
                    ctx.fillStyle = '#8B4513';
                    ctx.fillRect(sx - 5 * s, sy - 40 * s, 10 * s, 40 * s);
                    ctx.fillStyle = '#228B22';
                    ctx.beginPath();
                    ctx.arc(sx, sy - 50 * s, 25 * s, 0, Math.PI * 2);
                    ctx.fill();
                    break;
                case 'stalactite':
                    ctx.fillStyle = '#5D4E37';
                    ctx.beginPath();
                    ctx.moveTo(sx - 15 * s, sy);
                    ctx.lineTo(sx, sy + 40 * s);
                    ctx.lineTo(sx + 15 * s, sy);
                    ctx.fill();
                    break;
                case 'glowstone':
                    ctx.save();
                    ctx.shadowColor = '#FFD700';
                    ctx.shadowBlur = 15 * s;
                    ctx.fillStyle = '#FFD700';
                    ctx.beginPath();
                    ctx.arc(sx, sy, 8 * s, 0, Math.PI * 2);
                    ctx.fill();
                    ctx.restore();
                    break;
                case 'castle_tower':
                    ctx.fillStyle = '#696969';
                    ctx.fillRect(sx - 15 * s, sy, 30 * s, 100 * s);
                    ctx.fillStyle = '#8B0000';
                    ctx.beginPath();
                    ctx.moveTo(sx - 18 * s, sy);
                    ctx.lineTo(sx, sy - 20 * s);
                    ctx.lineTo(sx + 18 * s, sy);
                    ctx.fill();
                    break;
            }
        }
    }

    function drawPlatforms() {
        for (let plat of platforms) {
            const sx = Math.floor(plat.x - camera.x);
            const sy = Math.floor(plat.y - camera.y);
            
            if (sx + plat.width < 0 || sx > viewWidth) continue;
            
            ctx.fillStyle = plat.color;
            ctx.fillRect(sx, sy, plat.width, plat.height);
            
            ctx.fillStyle = plat.topColor;
            ctx.fillRect(sx, sy, plat.width, 6);
            
            if (plat.type === 'ground' || plat.type === 'grass') {
                ctx.fillStyle = '#654321';
                for (let i = 0; i < plat.width; i += 16) {
                    ctx.fillRect(sx + i + 4, sy + 12, 2, 8);
                    ctx.fillRect(sx + i + 10, sy + 16, 2, 6);
                }
            }
            
            if (plat.type === 'brick') {
                ctx.strokeStyle = '#8B4513';
                ctx.lineWidth = 2;
                ctx.strokeRect(sx + 1, sy + 1, plat.width - 2, plat.height - 2);
                
                ctx.beginPath();
                ctx.moveTo(sx + plat.width/2, sy + 2);
                ctx.lineTo(sx + plat.width/2, sy + plat.height - 2);
                ctx.moveTo(sx + 2, sy + plat.height/2);
                ctx.lineTo(sx + plat.width - 2, sy + plat.height/2);
                ctx.stroke();
                
                if (plat.hit) {
                    ctx.fillStyle = 'rgba(0,0,0,0.3)';
                    ctx.fillRect(sx, sy, plat.width, plat.height);
                }
            }
            
            if (plat.type === 'moving') {
                ctx.strokeStyle = '#9370DB';
                ctx.lineWidth = 2;
                ctx.strokeRect(sx + 1, sy + 1, plat.width - 2, plat.height - 2);
            }
            
            if (plat.type === 'cloud') {
                ctx.fillStyle = 'rgba(255,255,255,0.5)';
                for (let i = 0; i < plat.width; i += 20) {
                    ctx.beginPath();
                    ctx.arc(sx + i + 10, sy + plat.height/2, 12, 0, Math.PI * 2);
                    ctx.fill();
                }
            }
        }
    }

    function drawFlags() {
        for (let flag of flags) {
            const sx = Math.floor(flag.x - camera.x);
            const sy = Math.floor(flag.y - camera.y);
            
            ctx.fillStyle = '#8B4513';
            ctx.fillRect(sx, sy, flag.width, flag.height);
            
            const waveOffset = Math.sin(Date.now() / 200) * 3;
            ctx.fillStyle = '#FF4500';
            ctx.beginPath();
            ctx.moveTo(sx + flag.width, sy);
            ctx.lineTo(sx + flag.width + 50 + waveOffset, sy + 20);
            ctx.lineTo(sx + flag.width, sy + 40);
            ctx.fill();
            
            ctx.fillStyle = '#FFD700';
            ctx.fillStyle = '#FFD700';
            ctx.beginPath();
            ctx.arc(sx + flag.width, sy - 5, 8, 0, Math.PI * 2);
            ctx.fill();
        }
    }

    function drawCoins() {
        for (let coin of coinsList) {
            coin.draw(ctx, camera.x, camera.y);
        }
    }

    function drawItems() {
        for (let item of items) {
            item.draw(ctx, camera.x, camera.y);
        }
    }

    function drawEnemies() {
        for (let enemy of enemies) {
            enemy.draw(ctx, camera.x, camera.y);
        }
    }

    function drawProjectiles() {
        for (let proj of projectiles) {
            proj.draw(ctx, camera.x, camera.y);
        }
    }

    function drawParticles() {
        for (let particle of particles) {
            particle.draw(ctx, camera.x, camera.y);
        }
    }

    function drawBossHealthBar() {
        const barWidth = 300;
        const barHeight = 20;
        const x = (viewWidth - barWidth) / 2;
        const y = 50;
        
        ctx.fillStyle = 'rgba(0,0,0,0.5)';
        ctx.fillRect(x - 2, y - 2, barWidth + 4, barHeight + 4);
        
        ctx.fillStyle = '#333';
        ctx.fillRect(x, y, barWidth, barHeight);
        
        const healthPercent = boss.health / boss.maxHealth;
        let color = '#E74C3C';
        if (boss.phase === 2) color = '#9B59B6';
        if (boss.phase === 3) color = '#FF4500';
        
        ctx.fillStyle = color;
        ctx.fillRect(x, y, barWidth * healthPercent, barHeight);
        
        ctx.fillStyle = '#fff';
        ctx.font = 'bold 14px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('BOSS', viewWidth / 2, y + 15);
    }

    // ==================== 菜单绘制 ====================
    function drawMenu() {
        const gradient = ctx.createLinearGradient(0, 0, 0, viewHeight);
        gradient.addColorStop(0, '#FF6B9D');
        gradient.addColorStop(0.5, '#C44569');
        gradient.addColorStop(1, '#574B90');
        ctx.fillStyle = gradient;
        ctx.fillRect(0, 0, viewWidth, viewHeight);
        
        ctx.fillStyle = 'rgba(255,255,255,0.3)';
        for (let i = 0; i < 20; i++) {
            const x = (i * 100 + Date.now() * 0.02) % (viewWidth + 100) - 50;
            const y = 50 + (i * 47) % (viewHeight - 100);
            ctx.beginPath();
            ctx.arc(x, y, 3 + (i % 5), 0, Math.PI * 2);
            ctx.fill();
        }
        
        ctx.save();
        ctx.font = 'bold 48px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillStyle = '#FFD700';
        ctx.strokeStyle = '#FF6B35';
        ctx.lineWidth = 4;
        ctx.strokeText('米奇妙妙屋', viewWidth/2, 120);
        ctx.fillText('米奇妙妙屋', viewWidth/2, 120);
        ctx.restore();
        
        ctx.font = '20px sans-serif';
        ctx.fillStyle = 'rgba(255,255,255,0.9)';
        ctx.textAlign = 'center';
        ctx.fillText('横版闯关冒险', viewWidth/2, 160);
        
        const startY = 230;
        const spacing = 55;
        
        for (let i = 0; i < menuItems.length; i++) {
            const y = startY + i * spacing;
            const isSelected = i === menuSelection;
            
            if (isSelected) {
                ctx.fillStyle = 'rgba(255,255,255,0.3)';
                ctx.fillRect(viewWidth/2 - 150, y - 25, 300, 45);
                ctx.strokeStyle = '#FFD700';
                ctx.lineWidth = 3;
                ctx.strokeRect(viewWidth/2 - 150, y - 25, 300, 45);
            }
            
            ctx.font = isSelected ? 'bold 24px sans-serif' : '22px sans-serif';
            ctx.fillStyle = isSelected ? '#FFD700' : '#fff';
            ctx.textAlign = 'center';
            ctx.fillText(menuItems[i], viewWidth/2, y + 5);
        }
        
        ctx.font = '14px sans-serif';
        ctx.fillStyle = 'rgba(255,255,255,0.6)';
        ctx.fillText('↑↓ 选择  Enter 确认', viewWidth/2, viewHeight - 40);
    }

    function drawCharacterSelect() {
        const gradient = ctx.createLinearGradient(0, 0, 0, viewHeight);
        gradient.addColorStop(0, '#667eea');
        gradient.addColorStop(1, '#764ba2');
        ctx.fillStyle = gradient;
        ctx.fillRect(0, 0, viewWidth, viewHeight);
        
        ctx.font = 'bold 36px sans-serif';
        ctx.fillStyle = '#fff';
        ctx.textAlign = 'center';
        ctx.fillText('选择角色', viewWidth/2, 70);
        
        const chars = Object.keys(CHARACTERS);
        const cardWidth = 150;
        const cardHeight = 220;
        const totalWidth = chars.length * (cardWidth + 20) - 20;
        const startX = (viewWidth - totalWidth) / 2;
        
        for (let i = 0; i < chars.length; i++) {
            const char = CHARACTERS[chars[i]];
            const x = startX + i * (cardWidth + 20);
            const y = 110;
            const isSelected = i === characterIndex;
            
            ctx.fillStyle = isSelected ? 'rgba(255,215,0,0.3)' : 'rgba(255,255,255,0.15)';
            ctx.fillRect(x, y, cardWidth, cardHeight);
            ctx.strokeStyle = isSelected ? '#FFD700' : 'rgba(255,255,255,0.3)';
            ctx.lineWidth = isSelected ? 4 : 2;
            ctx.strokeRect(x, y, cardWidth, cardHeight);
            
            const charX = x + cardWidth/2 - 14;
            const charY = y + 30;
            ctx.fillStyle = char.color;
            ctx.fillRect(charX + 4, charY + 10, 20, 18);
            ctx.fillStyle = '#FFE4C4';
            ctx.fillRect(charX + 3, charY, 22, 14);
            ctx.fillStyle = char.secondaryColor;
            ctx.fillRect(charX + 2, charY, 24, 6);
            ctx.fillStyle = '#000';
            ctx.fillRect(charX + 14, charY + 6, 3, 3);
            ctx.fillStyle = char.secondaryColor;
            ctx.fillRect(charX + 6, charY + 28, 6, 8);
            ctx.fillRect(charX + 16, charY + 28, 6, 8);
            
            ctx.font = 'bold 20px sans-serif';
            ctx.fillStyle = '#fff';
            ctx.textAlign = 'center';
            ctx.fillText(char.name, x + cardWidth/2, y + 90);
            
            ctx.font = '13px sans-serif';
            ctx.fillStyle = 'rgba(255,255,255,0.8)';
            ctx.fillText(char.description, x + cardWidth/2, y + 110);
            
            ctx.font = '12px sans-serif';
            ctx.fillStyle = '#FFD700';
            ctx.fillText(`速度: ${Math.round(char.speed / 3.5)}`, x + cardWidth/2, y + 135);
            ctx.fillText(`血量: ${char.maxHealth}`, x + cardWidth/2, y + 152);
            ctx.fillText(`跳跃: ${Math.round(char.jumpPower / 6)}`, x + cardWidth/2, y + 169);
            
            ctx.fillStyle = '#98D8C8';
            ctx.fillText(`技能: ${char.skillName}`, x + cardWidth/2, y + 190);
            ctx.fillStyle = '#DDA0DD';
            ctx.fillText(`特殊: ${char.specialName}`, x + cardWidth/2, y + 208);
        }
        
        ctx.font = '14px sans-serif';
        ctx.fillStyle = 'rgba(255,255,255,0.6)';
        ctx.fillText('← → 选择角色  Enter 确认  ESC 返回', viewWidth/2, viewHeight - 40);
    }

    function drawLevelSelect() {
        const gradient = ctx.createLinearGradient(0, 0, 0, viewHeight);
        gradient.addColorStop(0, '#11998e');
        gradient.addColorStop(1, '#38ef7d');
        ctx.fillStyle = gradient;
        ctx.fillRect(0, 0, viewWidth, viewHeight);
        
        ctx.font = 'bold 36px sans-serif';
        ctx.fillStyle = '#fff';
        ctx.textAlign = 'center';
        ctx.fillText('选择关卡', viewWidth/2, 80);
        
        const levels = [
            { name: '青青草原', desc: '简单难度', color: '#228B22' },
            { name: '洞穴探险', desc: '中等难度', color: '#8B4513' },
            { name: '天空城堡', desc: 'BOSS战', color: '#9370DB' }
        ];
        
        const cardWidth = 180;
        const cardHeight = 200;
        const totalWidth = levels.length * (cardWidth + 30) - 30;
        const startX = (viewWidth - totalWidth) / 2;
        
        for (let i = 0; i < levels.length; i++) {
            const level = levels[i];
            const x = startX + i * (cardWidth + 30);
            const y = 130;
            const isSelected = i === levelIndex;
            const unlocked = i < unlockedLevels;
            
            ctx.fillStyle = unlocked ? (isSelected ? 'rgba(255,215,0,0.3)' : 'rgba(255,255,255,0.2)') : 'rgba(0,0,0,0.4)';
            ctx.fillRect(x, y, cardWidth, cardHeight);
            ctx.strokeStyle = unlocked ? (isSelected ? '#FFD700' : 'rgba(255,255,255,0.4)') : 'rgba(100,100,100,0.5)';
            ctx.lineWidth = isSelected ? 4 : 2;
            ctx.strokeRect(x, y, cardWidth, cardHeight);
            
            ctx.fillStyle = level.color;
            ctx.fillRect(x + 20, y + 20, cardWidth - 40, 80);
            
            ctx.fillStyle = '#fff';
            ctx.fillRect(x + 20, y + 80, cardWidth - 40, 20);
            
            ctx.font = 'bold 22px sans-serif';
            ctx.fillStyle = unlocked ? '#fff' : '#888';
            ctx.textAlign = 'center';
            ctx.fillText(`第${i+1}关`, x + cardWidth/2, y + 125);
            
            ctx.font = '16px sans-serif';
            ctx.fillText(level.name, x + cardWidth/2, y + 150);
            
            ctx.font = '13px sans-serif';
            ctx.fillStyle = unlocked ? 'rgba(255,255,255,0.7)' : '#666';
            ctx.fillText(level.desc, x + cardWidth/2, y + 170);
            
            if (!unlocked) {
                ctx.font = '30px sans-serif';
                ctx.fillStyle = '#888';
                ctx.fillText('🔒', x + cardWidth/2, y + 65);
            }
        }
        
        ctx.font = '14px sans-serif';
        ctx.fillStyle = 'rgba(255,255,255,0.6)';
        ctx.fillText('← → 选择关卡  Enter 开始  ESC 返回', viewWidth/2, viewHeight - 40);
    }

    function drawInstructions() {
        const gradient = ctx.createLinearGradient(0, 0, 0, viewHeight);
        gradient.addColorStop(0, '#f093fb');
        gradient.addColorStop(1, '#f5576c');
        ctx.fillStyle = gradient;
        ctx.fillRect(0, 0, viewWidth, viewHeight);
        
        ctx.font = 'bold 36px sans-serif';
        ctx.fillStyle = '#fff';
        ctx.textAlign = 'center';
        ctx.fillText('游戏说明', viewWidth/2, 60);
        
        const instructions = [
            '【电脑操作】',
            '← → 或 A/D：左右移动',
            '↑ W 或 空格：跳跃',
            'J键：技能',
            'K键：特殊技能',
            'P键 或 ESC：暂停',
            '',
            '【手机操作】',
            '左侧摇杆：移动',
            '右侧按钮：跳/技能/特殊',
            '',
            '【游戏提示】',
            '踩敌人头部可以消灭敌人',
            '收集金币和道具增强实力',
            '到达终点旗帜即可通关',
            '小心陷阱和掉落！'
        ];
        
        ctx.font = '16px sans-serif';
        ctx.fillStyle = '#fff';
        ctx.textAlign = 'left';
        
        const startY = 110;
        for (let i = 0; i < instructions.length; i++) {
            ctx.fillText(instructions[i], 80, startY + i * 28);
        }
        
        ctx.font = '14px sans-serif';
        ctx.fillStyle = 'rgba(255,255,255,0.6)';
        ctx.textAlign = 'center';
        ctx.fillText('按 Enter 或 ESC 返回', viewWidth/2, viewHeight - 40);
    }

    function drawSettings() {
        const gradient = ctx.createLinearGradient(0, 0, 0, viewHeight);
        gradient.addColorStop(0, '#4facfe');
        gradient.addColorStop(1, '#00f2fe');
        ctx.fillStyle = gradient;
        ctx.fillRect(0, 0, viewWidth, viewHeight);
        
        ctx.font = 'bold 36px sans-serif';
        ctx.fillStyle = '#fff';
        ctx.textAlign = 'center';
        ctx.fillText('设置', viewWidth/2, 80);
        
        const settings = [
            { label: '音效', value: soundEnabled ? '开启' : '关闭' },
            { label: '音乐', value: musicEnabled ? '开启' : '关闭' },
            { label: '清除存档', value: '重置' }
        ];
        
        const startY = 160;
        const spacing = 60;
        
        for (let i = 0; i < settings.length; i++) {
            const y = startY + i * spacing;
            const isSelected = i === settingsSelection;
            
            if (isSelected) {
                ctx.fillStyle = 'rgba(255,255,255,0.3)';
                ctx.fillRect(viewWidth/2 - 200, y - 20, 400, 45);
                ctx.strokeStyle = '#FFD700';
                ctx.lineWidth = 3;
                ctx.strokeRect(viewWidth/2 - 200, y - 20, 400, 45);
            }
            
            ctx.font = '22px sans-serif';
            ctx.fillStyle = '#fff';
            ctx.textAlign = 'left';
            ctx.fillText(settings[i].label, viewWidth/2 - 180, y + 8);
            
            ctx.textAlign = 'right';
            ctx.fillStyle = isSelected ? '#FFD700' : 'rgba(255,255,255,0.8)';
            ctx.fillText(settings[i].value, viewWidth/2 + 180, y + 8);
        }
        
        ctx.font = '14px sans-serif';
        ctx.fillStyle = 'rgba(255,255,255,0.6)';
        ctx.textAlign = 'center';
        ctx.fillText('↑↓ 选择  Enter 切换  ESC 返回', viewWidth/2, viewHeight - 40);
    }

    // ==================== HUD 更新 ====================
    function updateHUD() {
        if (!player) return;
        
        const healthPercent = (player.health / player.maxHealth) * 100;
        document.getElementById('healthFill').style.width = healthPercent + '%';
        document.getElementById('coinNum').textContent = coins;
        document.getElementById('levelText').textContent = `第${currentLevel + 1}关`;
        
        const skillCD = Math.max(0, player.skillCooldown) / player.char.skillCooldown * 100;
        document.getElementById('skillCooldown').style.height = skillCD + '%';
        
        const specialCD = Math.max(0, player.specialCooldown) / player.char.specialCooldown * 100;
        document.getElementById('specialCooldown').style.height = specialCD + '%';
        
        const char = CHARACTERS[selectedCharacter];
        document.getElementById('playerIcon').style.background = `linear-gradient(135deg, ${char.color}, ${char.secondaryColor})`;
    }

    // ==================== 游戏控制 ====================
    function startLevel(levelNum) {
        initAudio();
        currentLevel = levelNum;
        coins = 0;
        
        generateLevel(levelNum);
        
        const groundY = viewHeight - TILE_SIZE * 2;
        player = new Player(50, groundY - 50, selectedCharacter);
        
        camera.x = 0;
        camera.y = 0;
        
        gameState = GAME_STATE.PLAYING;
        
        document.getElementById('hud').classList.remove('hidden');
        document.getElementById('pauseMenu').classList.add('hidden');
        document.getElementById('gameOverMenu').classList.add('hidden');
        document.getElementById('levelCompleteMenu').classList.add('hidden');
        
        updateHUD();
    }

    function pauseGame() {
        if (gameState !== GAME_STATE.PLAYING) return;
        gameState = GAME_STATE.PAUSED;
        document.getElementById('pauseMenu').classList.remove('hidden');
    }

    function resumeGame() {
        if (gameState !== GAME_STATE.PAUSED) return;
        gameState = GAME_STATE.PLAYING;
        document.getElementById('pauseMenu').classList.add('hidden');
    }

    function gameOver() {
        gameState = GAME_STATE.GAME_OVER;
        document.getElementById('gameOverMenu').classList.remove('hidden');
    }

    function levelComplete() {
        if (gameState !== GAME_STATE.PLAYING) return;
        gameState = GAME_STATE.LEVEL_COMPLETE;
        
        totalCoins += coins;
        
        if (currentLevel + 1 >= unlockedLevels && currentLevel + 2 <= 3) {
            unlockedLevels = currentLevel + 2;
        }
        
        saveGame();
        
        document.getElementById('levelCompleteTitle').textContent = '关卡完成！';
        document.getElementById('levelCompleteStats').innerHTML = 
            `获得金币：${coins}<br>总金币：${totalCoins}`;
        
        const nextBtn = document.getElementById('nextLevelBtn');
        if (currentLevel >= 2) {
            nextBtn.style.display = 'none';
        } else {
            nextBtn.style.display = 'block';
        }
        
        playSound('victory');
        document.getElementById('levelCompleteMenu').classList.remove('hidden');
    }

    function victory() {
        gameState = GAME_STATE.VICTORY;
        
        totalCoins += coins;
        if (3 > unlockedLevels) unlockedLevels = 3;
        saveGame();
        
        document.getElementById('levelCompleteTitle').textContent = '🎉 米奇妙妙屋通关！ 🎉';
        document.getElementById('levelCompleteStats').innerHTML = 
            `恭喜你通关所有关卡！<br>获得金币：${coins}<br>总金币：${totalCoins}`;
        document.getElementById('nextLevelBtn').style.display = 'none';
        document.getElementById('levelCompleteMenu').classList.remove('hidden');
    }

    function nextLevel() {
        if (currentLevel < 2) {
            startLevel(currentLevel + 1);
        }
    }

    function restartLevel() {
        startLevel(currentLevel);
    }

    function backToMenu() {
        gameState = GAME_STATE.MENU;
        menuSelection = 0;
        player = null;
        document.getElementById('hud').classList.add('hidden');
        document.getElementById('pauseMenu').classList.add('hidden');
        document.getElementById('gameOverMenu').classList.add('hidden');
        document.getElementById('levelCompleteMenu').classList.add('hidden');
    }

    // ==================== 公共接口 ====================
    return {
        init: init,
        pauseGame: pauseGame,
        resumeGame: resumeGame,
        restartLevel: restartLevel,
        nextLevel: nextLevel,
        backToMenu: backToMenu
    };
})();

window.addEventListener('load', () => {
    Game.init();
});
