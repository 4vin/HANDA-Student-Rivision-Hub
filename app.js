
    (() => {
      /* ======================================================================
         1. STATE & STORAGE (3 MODULES x 3 PROGRESSIVE LEVELS)
         ====================================================================== */
      const TECH_ORDER = ['parts', 'mouse', 'printer', 'safety', 'keyboard', 'quiz'];
      const HYGIENE_ORDER = ['h_wash', 'h_teeth', 'h_cough', 'h_fuel', 'h_mosquito', 'h_sun', 'h_quiz'];
      const ROAD_ORDER = ['r_cross','r_helmet','r_signs','r_quiz'];
      const BOUNDARIES_ORDER = ['b_bubble', 'b_consent', 'b_redflags', 'b_helpers', 'b_touch', 'b_quiz'];
      const STORAGE_KEY = 'handa_discovery_hub_v30_complete';
      let memoryFallbackStorage = null;

      const LEVEL_META = {
        1: { label: 'Level 1', badge: 'Level 1', desc: 'Choose a topic and learn together!' },
        2: { label: 'Level 2', badge: 'Level 2', desc: 'Choose a topic and learn together!' },
        3: { label: 'Level 3', badge: 'Level 3', desc: 'Choose a topic and learn together!' }
      };

      function getDefaultState() {
        return {
          activeSection: 'tech',
          currentLevel: 1,
          completedByLevel: { 1: [], 2: [], 3: [] },
          completedHygieneByLevel: { 1: [], 2: [], 3: [] },
          completedBoundariesByLevel: { 1: [], 2: [], 3: [] },
          completedRoadByLevel: { 1: [], 2: [], 3: [] },
          completedEnglishByLevel: { 1: [], 2: [], 3: [] },
          completedMathsByLevel: { 1: [], 2: [], 3: [] },
          completedCustomBySection: {},
          discoveredByLevel: { 1: [], 2: [], 3: [] },
          safetyByLevel: { 1: [], 2: [], 3: [] },
          studentName: 'Handa Star Student',
          soundOn: true,
          activeModule: 'map'
        };
      }

      function normalizeLvl(lvl) {
        return lvl === 2 ? 2 : lvl === 3 ? 3 : 1;
      }

      function loadState() {
        try {
          const raw = localStorage.getItem(STORAGE_KEY) || memoryFallbackStorage;
          if (!raw) return getDefaultState();
          const parsed = Object.assign(getDefaultState(), JSON.parse(raw));
          if (!['tech', 'hygiene', 'boundaries', 'road', 'english', 'maths'].includes(parsed.activeSection)) parsed.activeSection = 'tech';
          if (['boundaries','road'].includes(parsed.activeSection)) parsed.activeSection='hygiene';
          parsed.currentLevel = ['tech','hygiene'].includes(parsed.activeSection) ? 1 : normalizeLvl(parsed.currentLevel);
          [1, 2, 3].forEach(k => {
            if (!Array.isArray(parsed.completedByLevel[k])) parsed.completedByLevel[k] = [];
            if (!Array.isArray(parsed.completedHygieneByLevel[k])) parsed.completedHygieneByLevel[k] = [];
            if (!Array.isArray(parsed.completedBoundariesByLevel[k])) parsed.completedBoundariesByLevel[k] = [];
            if (!Array.isArray(parsed.completedRoadByLevel[k])) parsed.completedRoadByLevel[k] = [];
            if (!Array.isArray(parsed.completedEnglishByLevel[k])) parsed.completedEnglishByLevel[k] = [];
            if (!Array.isArray(parsed.completedMathsByLevel[k])) parsed.completedMathsByLevel[k] = [];
            if (!Array.isArray(parsed.safetyByLevel[k])) parsed.safetyByLevel[k] = [];
          });
          return parsed;
        } catch (e) {
          return getDefaultState();
        }
      }

      function saveState() {
        try {
          const serialized = JSON.stringify(state);
          memoryFallbackStorage = serialized;
          localStorage.setItem(STORAGE_KEY, serialized);
        } catch (e) {}
      }

      let state = loadState();

      function getCompleted() {
        const lvl = normalizeLvl(state.currentLevel);
        if (state.activeSection === 'hygiene') return state.completedHygieneByLevel[lvl] || [];
        if (state.activeSection === 'boundaries') return state.completedBoundariesByLevel[lvl] || [];
        if (state.activeSection === 'road') return state.completedRoadByLevel[lvl] || [];
        if (state.activeSection === 'english') return state.completedEnglishByLevel[lvl] || [];
        if (state.activeSection === 'maths') return state.completedMathsByLevel[lvl] || [];
        if(state.activeSection.startsWith('custom_subject_')){state.completedCustomBySection=state.completedCustomBySection||{};state.completedCustomBySection[state.activeSection]=state.completedCustomBySection[state.activeSection]||{1:[],2:[],3:[]};return state.completedCustomBySection[state.activeSection][lvl]||[];}
        return state.completedByLevel[lvl] || [];
      }

      /* ======================================================================
         2. SOUND EFFECTS
         ====================================================================== */
      let audioCtx = null;
      function getAudioContext() {
        if (!audioCtx) {
          const AC = window.AudioContext || window.webkitAudioContext;
          if (AC) audioCtx = new AC();
        }
        if (audioCtx && audioCtx.state === 'suspended') audioCtx.resume().catch(() => {});
        return audioCtx;
      }

      function playSound(type) {
        if (!state.soundOn) return;
        const ctx = getAudioContext();
        if (!ctx) return;
        const now = ctx.currentTime;
        const playTone = (freq, offset, dur, vol = 0.16) => {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(freq, now + offset);
          gain.gain.setValueAtTime(0.001, now + offset);
          gain.gain.linearRampToValueAtTime(vol, now + offset + 0.015);
          gain.gain.exponentialRampToValueAtTime(0.001, now + offset + dur);
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start(now + offset);
          osc.stop(now + offset + dur + 0.02);
        };
        if (type === 'wheelTick') playTone(900, 0, 0.055, 0.08);
        else if (type === 'click') playTone(523.25, 0, 0.14);
        else if (type === 'pop') { playTone(587.33, 0, 0.18); playTone(880, 0.05, 0.2); }
        else if (type === 'success') [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => playTone(f, i * 0.075, 0.3));
        else if (type === 'boing') { playTone(349.23, 0, 0.18); playTone(293.66, 0.11, 0.24); }
      }

      function toggleSound() {
        state.soundOn = !state.soundOn;
        saveState();
        updateHeaderUI();
        if (state.soundOn) playSound('click');
      }

      /* ======================================================================
         3. HALO MASCOT FEEDBACK & VARIED PHRASES
         ====================================================================== */
      const HALO_ENCOURAGEMENTS = [
        { main: 'Welcome, friend! My name is HALO. Tap an activity to begin!', sub: 'Try a hands-on activity and practice the movement together.' },
        { main: 'You are doing awesome! Want to try a harder level?', sub: 'Level 1 starts simple, Level 2 steps up, and Level 3 challenges you!' },
        { main: 'Every try makes your brain stronger!', sub: 'Tap HALO anytime for a new tip or cheer.' },
        { main: 'Great focus! Take your time and test your skills.', sub: 'Connect lines, slide dials, type fast, and earn stars!' },
        { main: 'High-five, friend! Teamwork and curiosity win every time.', sub: 'Pick any mission card on the board to keep going!' }
      ];
      let kiriPhraseIdx = 0;

      function setKiriExpression(mode) {
        const smile = document.getElementById('kiri-mouth-smile');
        const cheer = document.getElementById('kiri-mouth-cheer');
        const oops = document.getElementById('kiri-mouth-oops');
        const eyesNormal = document.getElementById('kiri-eyes-normal');
        const eyesHappy = document.getElementById('kiri-eyes-happy');
        const sparkles = document.getElementById('kiri-sparkles');

        if (smile) smile.classList.toggle('hidden', mode !== 'normal');
        if (cheer) cheer.classList.toggle('hidden', mode !== 'happy');
        if (oops) oops.classList.toggle('hidden', mode !== 'oops');
        if (eyesNormal) eyesNormal.classList.toggle('hidden', mode === 'happy');
        if (eyesHappy) eyesHappy.classList.toggle('hidden', mode !== 'happy');
        if (sparkles) sparkles.classList.toggle('hidden', mode !== 'happy');
      }

      function setKiriMessage(mainMsg, subMsg = '', animateCheer = false) {
        const enEl = document.getElementById('kiri-text-en');
        const subEl = document.getElementById('kiri-text-sub');
        if (enEl) enEl.textContent = document.body.classList.contains('lang-both') ? 'Choose a topic and revise together! / ជ្រើសរើសប្រធានបទ ហើយរំលឹកមេរៀនជាមួយគ្នា!' : document.body.classList.contains('lang-km') ? 'ជ្រើសរើសប្រធានបទ ហើយរំលឹកមេរៀនជាមួយគ្នា!' : 'Choose a topic and revise together!';
        if (subEl) subEl.textContent = document.body.classList.contains('lang-both') ? 'Review with flashcards, matching, fill in the blank and a quiz. / រំលឹកមេរៀនដោយប្រើកាត ផ្គូផ្គង បំពេញចន្លោះ និងសំណួរ។' : document.body.classList.contains('lang-km') ? 'រំលឹកមេរៀនដោយប្រើកាត ផ្គូផ្គង បំពេញចន្លោះ និងសំណួរ។' : 'Review with flashcards, matching, fill in the blank and a quiz.';

        if (animateCheer) {
          const box = document.getElementById('kiri-avatar-box');
          if (box) {
            box.classList.remove('kiri-excited-jump');
            void box.offsetWidth;
            box.classList.add('kiri-excited-jump');
          }
          setKiriExpression('happy');
          clearTimeout(window._kiriMouthTimer);
          window._kiriMouthTimer = setTimeout(() => setKiriExpression('normal'), 1100);
        }
      }

      function triggerKiriReaction(type) {
        const box = document.getElementById('kiri-avatar-box');
        const pill = document.getElementById('kiri-reaction-pill');
        if (!box || !pill) return;

        box.classList.remove('kiri-nod-yes', 'kiri-shake-no', 'kiri-excited-jump', 'ring-4', 'ring-emerald-400', 'ring-rose-400');
        void box.offsetWidth;
        clearTimeout(window._kiriReactTimer);
        clearTimeout(window._kiriMouthTimer);

        if (type === 'good') {
          box.classList.add('kiri-nod-yes', 'ring-4', 'ring-emerald-400');
          pill.textContent = T('Correct!','ត្រឹមត្រូវ!');
          pill.className = 'absolute -bottom-2.5 left-1/2 -translate-x-1/2 whitespace-nowrap px-3 py-0.5 rounded-full text-xs font-title font-bold shadow border bg-emerald-500 text-white border-emerald-700';
          setKiriExpression('happy');
        } else if (type === 'talk') {
          box.classList.add('kiri-nod-yes');
          pill.textContent = '💬';
          pill.className = 'absolute -bottom-2.5 left-1/2 -translate-x-1/2 whitespace-nowrap px-3 py-0.5 rounded-full text-xs font-title font-bold shadow border bg-white text-slate-700 border-slate-300';
          setKiriExpression('happy');
        } else {
          box.classList.add('kiri-shake-no', 'ring-4', 'ring-rose-400');
          pill.textContent = T('Not quite!','មិនទាន់ត្រឹមត្រូវទេ!');
          pill.className = 'absolute -bottom-2.5 left-1/2 -translate-x-1/2 whitespace-nowrap px-3 py-0.5 rounded-full text-xs font-title font-bold shadow border bg-rose-500 text-white border-rose-700';
          setKiriExpression('oops');
        }

        window._kiriReactTimer = setTimeout(() => {
          box.classList.remove('kiri-nod-yes', 'kiri-shake-no', 'kiri-excited-jump', 'ring-4', 'ring-emerald-400', 'ring-rose-400');
          pill.classList.add('hidden');
          setKiriExpression('normal');
        }, 1500);
      }

      function kiriEncourage() {
        const box=document.getElementById('kiri-avatar-box'), bubble=document.getElementById('kiri-float-speech');
        if(!box||!bubble||box.classList.contains('halo-away')||box.classList.contains('halo-angry'))return;
        clearTimeout(window._kiriTickleTimer);clearTimeout(window._haloReturnTimer);
        kiriPhraseIdx++;
        playSound('success');triggerKiriReaction('talk');
        const count=kiriPhraseIdx;
        bubble.textContent=count===7?T('Okay, stop!','បានហើយ ឈប់ទៅ!'):count>=4?T('Come on, focus on the work!','តោះ ផ្តោតលើមេរៀន!'):T('It tickles!','ក្រញិចណាស់!');
        bubble.hidden=false;
        const reset=()=>{kiriPhraseIdx=0;bubble.hidden=true;box.classList.remove('halo-angry','halo-away');setKiriExpression('normal');};
        if(count===7){
          box.classList.add('halo-angry');setKiriExpression('oops');
          window._kiriTickleTimer=setTimeout(()=>{bubble.hidden=true;box.classList.add('halo-away');window._haloReturnTimer=setTimeout(reset,850);},1600);
        }else window._kiriTickleTimer=setTimeout(reset,6000);
      }

      function showToast(msg) {
        const banner = document.getElementById('toast-banner');
        const inner = document.getElementById('toast-inner');
        if (!banner || !inner) return;
        inner.textContent = msg;
        banner.classList.remove('opacity-0');
        banner.classList.add('opacity-100');
        clearTimeout(window._toastTimer);
        window._toastTimer = setTimeout(() => {
          banner.classList.add('opacity-0');
          banner.classList.remove('opacity-100');
        }, 2000);
      }

      /* ======================================================================
         4. NAVIGATION & MODULE/LEVEL SWITCHERS
         ====================================================================== */
      function updateHeaderUI() {
        const lvl = normalizeLvl(state.currentLevel);
        const cards = getCurrentCards();
        const eggText = document.getElementById('egg-counter-text');
        if (eggText) eggText.textContent = `${getCompleted().length} / ${cards.length}`;
        const icon = document.getElementById('sound-toggle-icon');
        if (icon) icon.textContent = state.soundOn ? '🔊' : '🔇';
        const lbl = document.getElementById('sound-toggle-label');
        if (lbl) lbl.textContent = state.soundOn ? 'Sounds On' : 'Muted';

        [1, 2, 3].forEach(n => {
          const hBtn = document.getElementById(`hdr-lvl-${n}`);
          if (hBtn) {
            hBtn.style.display = hasLevels(state.activeSection) ? '' : 'none';
            const activeColors = n === 1 ? 'bg-emerald-600 text-white' : n === 2 ? 'bg-sky-600 text-white' : 'bg-amber-600 text-white';
            hBtn.className = n === lvl
              ? `min-h-[46px] px-4 py-2.5 rounded-xl font-title font-bold text-xs sm:text-sm transition-colors ${activeColors} text-center cursor-pointer`
              : 'min-h-[46px] px-4 py-2.5 rounded-xl font-title font-bold text-xs sm:text-sm transition-colors text-slate-700 hover:bg-white text-center cursor-pointer';
          }
        });
      }

      function selectSection(sec) {
        undoableTopics.clear();
        playSound('pop');
        state.activeSection = ['boundaries','road'].includes(sec) ? 'hygiene' : (Object.prototype.hasOwnProperty.call(SEC,sec) ? sec : 'tech');
        state.currentLevel=1;
        document.getElementById('kiri-banner')?.classList.remove('hidden');
        state.activeModule = 'map';
        resetAllLabStates();
        saveState();
        updateHeaderUI();
        renderActiveStage();
        const lvl = normalizeLvl(state.currentLevel);
        const titles = { english:'English', maths:'Mathematics', tech: 'Digital Tech', hygiene: 'Health & Hygiene', boundaries: 'Personal Boundaries', road: 'Road Safety' };
        setKiriMessage(
          `${titles[state.activeSection]} — Level ${lvl}!`,
          'Choose a topic to teach with flashcards, matching and typing.',
          true
        );
      }

      function selectLevel(lvl, inWorkspace = false) {
        if (normalizeLvl(lvl)!==normalizeLvl(state.currentLevel)) undoableTopics.clear();
        const cleanLvl = normalizeLvl(lvl);
        playSound('pop');
        state.currentLevel = cleanLvl;
        state.activeModule = 'map';
        resetAllLabStates();
        saveState();
        updateHeaderUI();
        if (inWorkspace) {
          renderActiveStage();
          setKiriMessage(
            `Switched to Level ${cleanLvl}!`,
            'Choose a topic and practise together.',
            true
          );
        }
      }

      function completeIsland(id) {
        const lvl = normalizeLvl(state.currentLevel);
        const list = getCompleted();
        if (!list.includes(id)) {
          list.push(id);
          if (state.activeSection === 'hygiene') state.completedHygieneByLevel[lvl] = list;
          else if (state.activeSection === 'boundaries') state.completedBoundariesByLevel[lvl] = list;
          else if (state.activeSection === 'road') state.completedRoadByLevel[lvl] = list;
          else if (state.activeSection === 'english') state.completedEnglishByLevel[lvl] = list;
          else if (state.activeSection === 'maths') state.completedMathsByLevel[lvl] = list;
          else if(state.activeSection.startsWith('custom_subject_')) state.completedCustomBySection[state.activeSection][lvl]=list;
          else state.completedByLevel[lvl] = list;
          saveState();
          updateHeaderUI();
          playSound('success');
          triggerKiriReaction('good');
          launchConfetti();
          showToast('⭐ Mission Star Earned!');
        }
      }

      function escapeAttr(value) {
        return String(value).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
      }

      async function startLab() {
        getAudioContext();
        playSound('success');
        const startButton=document.querySelector('#landing-screen button[onclick="startLab()"]');
        if(startButton)startButton.disabled=true;
        await lessonStorageReady;
        if(startButton)startButton.disabled=false;
        document.getElementById('landing-screen')?.classList.add('hidden');
        document.getElementById('lab-workspace')?.classList.remove('hidden');
        state.activeSection = '';
        state.activeModule = 'await_subject';
        document.getElementById('kiri-banner')?.classList.add('hidden');
        const stage = document.getElementById('active-stage');
        if (stage) stage.innerHTML = '';
        updateHeaderUI();
        setTimeout(() => {
          const menu = document.getElementById('module-menu-panel');
          if (menu && menu.hidden) toggleModuleMenu();
          document.getElementById('module-modal-title')?.focus();
        }, 0);
        setKiriMessage(
          'Welcome, friend! My name is HALO. Choose a module, level and activity!',
          'Choose a topic, then teach with flashcards, matching and typing.',
          true
        );
      }

      function goHome() {
        playSound('click');
        state.activeModule = 'map';
        resetAllLabStates();
        saveState();
        updateHeaderUI();
        renderActiveStage();
      }

      function openModule(id) {
        resetCrossingGame();
        resetTouchActivity();
        beginClassGame();
        initFreshGame(id, normalizeLvl(state.currentLevel));
        truthRound=0;truthAnswered=false;truthSelected=-1;truthChoices=shuffledIndexes(3);
        playSound('pop');
        state.activeModule = id;
        resetAllLabStates();
        saveState();
        updateHeaderUI();
        renderActiveStage();

        const card = getCurrentCards().find(c => c.id === id);
        if (id === 'h_cough' && normalizeLvl(state.currentLevel) === 2) {
          setKiriMessage('Two truths and one lie!', 'Take turns finding the lie.', true);
        } else if (freshState) {
          setKiriMessage(freshState.data.title, freshState.data.prompt, true);
        } else if (card) {
          setKiriMessage(card.kiriPrompt || card.title, card.physicalAction || 'Try the hands-on activity together!', true);
        }
      }

      function goToNextIsland(currentId) {
        const order = state.activeSection === 'road' ? ROAD_ORDER : state.activeSection === 'hygiene' ? HYGIENE_ORDER : state.activeSection === 'boundaries' ? BOUNDARIES_ORDER : TECH_ORDER;
        const idx = order.indexOf(currentId);
        if (idx >= 0 && idx + 1 < order.length) openModule(order[idx + 1]);
        else goHome();
      }

      /* ======================================================================
         5. MODULE CARDS DATA (3 PROGRESSIVE LEVELS PER MODULE, NO AGES)
         ====================================================================== */
      const TECH_CARDS_BY_LEVEL = {
        1: [
          { id: 'parts', num: 1, icon: '🖥️', title: 'Connect-A-Line Computer Desk', sub: 'Draw lines from Monitor, CPU, Keyboard & Mouse to their roles', water: 'from-sky-400 to-blue-600', kiriPrompt: 'Tap a part on the left and draw a line to its matching box on the right!', physicalAction: 'Movement: Point to a real screen, keyboard, and mouse nearby!' },
          { id: 'mouse', num: 2, icon: '🖱️', title: 'Mouse & Click Playground', sub: 'Pop bubbles, double-click eggs & sort into baskets', water: 'from-cyan-400 to-teal-600', kiriPrompt: 'Practice clicking bubbles, double-clicking eggs, and sorting items!', physicalAction: 'Movement: Rest your finger gently on the left button and click!' },
          { id: 'printer', num: 3, icon: '🖨️', title: 'The Color Printer Lab', sub: 'Pick a picture & print it onto a sheet of paper', water: 'from-amber-400 to-orange-500', kiriPrompt: 'Choose a picture on the left and tap Print Picture!', physicalAction: 'Movement: Pretend to lift a fresh printout carefully with two hands!' },
          { id: 'safety', num: 4, icon: '🪑', title: 'Healthy Posture & Habits', sub: 'Tap each healthy sitting, eye-break & clean-hands card', water: 'from-rose-400 to-pink-600', kiriPrompt: 'Tap each habit card and sit tall with feet flat on the floor!', physicalAction: 'Movement: Sit up straight and relax your shoulders right now!' },
          { id: 'keyboard', num: 5, icon: '⌨️', title: 'Monster Word Battle', sub: 'Type single words to attack monsters and watch HP bars move', water: 'from-emerald-400 to-green-600', kiriPrompt: 'Type each single word letter by letter to attack the monster!', physicalAction: 'Movement: Keep both hands ready on the keyboard!' },
          { id: 'quiz', num: 6, icon: '🏆', title: 'Level 1 Quiz & Award', sub: '8 questions about this subject + printable certificate', water: 'from-indigo-500 to-purple-600', kiriPrompt: 'Answer all 8 questions to earn your Level 1 Certificate!' }
        ],
        2: [
          { id: 'parts', num: 1, icon: '🧠', title: 'PC Hardware Slot Matcher', sub: 'Match CPU, RAM, SSD & GPU to their computer functions', water: 'from-blue-600 to-indigo-700', kiriPrompt: 'Match each internal hardware part to how it helps the computer run!', physicalAction: 'Challenge: Say how temporary memory differs from saved storage!' },
          { id: 'mouse', num: 2, icon: '📁', title: 'File Extension Organizer', sub: 'Sort .docx, .mp3, .png, .py & .html into folders', water: 'from-teal-500 to-emerald-700', kiriPrompt: 'Sort each file by its extension into Documents, Media, or Code!', physicalAction: 'Challenge: Name two file types you see on a computer!' },
          { id: 'printer', num: 3, icon: '✂️', title: 'Shortcut & Doc Studio', sub: 'Practice Copy, Paste, Undo & Save on a live document', water: 'from-orange-500 to-amber-600', kiriPrompt: 'Use the shortcuts in order to copy, paste, undo, and save!', physicalAction: 'Movement: Place fingers cleanly on your shortcut keys!' },
          { id: 'safety', num: 4, icon: '🔐', title: 'Password & Scam Spotter', sub: 'Build a strong password & spot tricky messages', water: 'from-pink-600 to-rose-700', kiriPrompt: 'Test a strong password and spot risky messages!', physicalAction: 'Challenge: Share why strong passwords keep accounts safe!' },
          { id: 'keyboard', num: 5, icon: '🚀', title: 'Sentence Battle Arena', sub: 'Type full sentences to strike bosses—wrong keys let bosses strike back!', water: 'from-emerald-600 to-teal-800', kiriPrompt: 'Type each full sentence carefully to land your attack!', physicalAction: 'Movement: Keep your eyes on the sentence as you type!' },
          { id: 'quiz', num: 6, icon: '🏅', title: 'Level 2 Quiz & Award', sub: '8 questions about this subject + printable certificate', water: 'from-purple-600 to-indigo-800', kiriPrompt: 'Complete all 8 Level 2 questions for your certificate!' }
        ],
        3: [
          { id: 'parts', num: 1, icon: '⚙️', title: 'System Tuning & Switch Lab', sub: 'Use sliders and power/cooling switches to tune performance', water: 'from-slate-700 to-indigo-900', kiriPrompt: 'Adjust the fan/workload slider and toggle system switches!', physicalAction: 'Challenge: Explain why devices warm up during heavy tasks!' },
          { id: 'mouse', num: 2, icon: '🗂️', title: 'Line-Match System & Files', sub: 'Draw lines connecting system tasks, files & safety actions', water: 'from-cyan-700 to-blue-900', kiriPrompt: 'Draw a line from each left item to its exact match on the right!', physicalAction: 'Challenge: Explain why organizing files saves time!' },
          { id: 'printer', num: 3, icon: '🧾', title: 'Print Queue & Preset Lab', sub: 'Choose paper size, color mode & copies before printing', water: 'from-amber-600 to-red-700', kiriPrompt: 'Set your print options and run the print job!', physicalAction: 'Challenge: Tell when black-and-white saves ink!' },
          { id: 'safety', num: 4, icon: '🕵️', title: 'Trap Radar & Privacy Check', sub: 'Flag suspicious links/requests & toggle privacy switches', water: 'from-rose-700 to-purple-900', kiriPrompt: 'Flag every trap message and turn ON privacy protections!', physicalAction: 'Challenge: What do you do when a pop-up looks suspicious?' },
          { id: 'keyboard', num: 5, icon: '⚔️', title: 'Grammar & Punctuation Bosses', sub: 'Type sentences with capital letters, commas & periods accurately!', water: 'from-emerald-700 to-slate-900', kiriPrompt: 'Watch capital letters, spaces, commas, and punctuation!', physicalAction: 'Movement: Check capitalization and punctuation before each word!' },
          { id: 'quiz', num: 6, icon: '👑', title: 'Level 3 Master Quiz & Award', sub: '8 questions about this subject + certificate', water: 'from-indigo-800 to-slate-950', kiriPrompt: 'Solve all 8 Level 3 questions to earn your award!' }
        ]
      };

      const HYGIENE_CARDS_BY_LEVEL = {
        1: [
          { id: 'h_wash', num: 1, icon: '🧼', title: '20-Second Handwash Scrub', sub: 'Scrub soap over all 6 hand zones until clean', water: 'from-sky-400 to-blue-600', kiriPrompt: 'Tap and scrub all 6 hand zones until every spot is clean!', physicalAction: 'Movement: Rub your palms, backs of hands, and fingers together!' },
          { id: 'h_teeth', num: 2, icon: '🪥', title: 'Brush the Teeth Model', sub: 'Sweep or tap across all 8 teeth until bright', water: 'from-cyan-400 to-teal-600', kiriPrompt: 'Brush across all 8 teeth so they shine!', physicalAction: 'Movement: Show gentle brushing motions in front of you!' },
          { id: 'h_cough', num: 3, icon: '🤧', title: 'Sneeze & Cough Shield', sub: 'Pick the right shield for each cough/sneeze moment', water: 'from-amber-400 to-orange-500', kiriPrompt: 'Choose the best way to block sneezes and coughs!', physicalAction: 'Movement: Practice coughing into your bent elbow!' },
          { id: 'h_fuel', num: 4, icon: '🍱', title: 'Healthy Lunchbox Sorter', sub: 'Pack 4 healthy foods & clean water into the lunchbox', water: 'from-emerald-400 to-green-600', kiriPrompt: 'Pack clean water and nutritious foods into the lunchbox!', physicalAction: 'Challenge: Name one healthy food you like to eat!' },
          { id: 'h_mosquito', num: 5, icon: '🦟', title: 'Dengue Yard Patrol', sub: 'Fix 4 standing-water spots around home & school', water: 'from-rose-400 to-pink-600', kiriPrompt: 'Tap all 4 standing-water hazards to make the yard safe!', physicalAction: 'Challenge: Where can rainwater collect outside?' },
          { id: 'h_quiz', num: 6, icon: '🏆', title: 'Level 1 Quiz & Award', sub: '8 questions about this subject + printable certificate', water: 'from-emerald-500 to-teal-700', kiriPrompt: 'Answer all 8 questions to earn your certificate!' }
        ],
        2: [
          { id: 'h_wash', num: 1, icon: '🔬', title: 'Water vs. Soap Lab', sub: 'Compare quick water rinse with 20-second soap scrub', water: 'from-blue-600 to-indigo-700', kiriPrompt: 'Test both handwashing trials to see how soap removes germs!', physicalAction: 'Challenge: Why is soap better than water alone on oily hands?' },
          { id: 'h_teeth', num: 2, icon: '🦷', title: 'Enamel Acid & Care Lab', sub: 'Restore tooth protection with water, flossing & fluoride', water: 'from-teal-600 to-cyan-700', kiriPrompt: 'Apply all 3 enamel defenses to bring mouth pH back up!', physicalAction: 'Challenge: How do sugary drinks affect tooth enamel?' },
          { id: 'h_cough', num: 3, icon: '🌬️', title: 'Fresh Air & Sharing Lab', sub: 'Activate airflow, masking & separate bottles', water: 'from-orange-500 to-amber-700', kiriPrompt: 'Turn on all 3 classroom protections against germs!', physicalAction: 'Challenge: Why should we not share water bottles?' },
          { id: 'h_fuel', num: 4, icon: '⚖️', title: 'Line-Match Nutrition & Fuel', sub: 'Draw lines from foods & water to how they help your body', water: 'from-emerald-600 to-green-800', kiriPrompt: 'Draw a line from each nutrition item on the left to its benefit on the right!', physicalAction: 'Challenge: How does water help you stay alert in class?' },
          { id: 'h_mosquito', num: 5, icon: '🏘️', title: 'Mosquito Lifecycle Steps', sub: 'Interrupt stages 1 through 4 in order', water: 'from-rose-600 to-pink-800', kiriPrompt: 'Tap stages 1 to 4 in order to stop mosquito breeding!', physicalAction: 'Challenge: Why check containers once a week?' },
          { id: 'h_quiz', num: 6, icon: '🏅', title: 'Level 2 Quiz & Award', sub: '8 questions about this subject + printable certificate', water: 'from-emerald-700 to-teal-900', kiriPrompt: 'Complete all 8 Level 2 questions for your certificate!' }
        ],
        3: [
          { id: 'h_wash', num: 1, icon: '🎚️', title: 'Scrub Slider & Hygiene Dial', sub: 'Set the scrub slider to 20s and flip hygiene switches', water: 'from-blue-700 to-slate-900', kiriPrompt: 'Slide to 20s and toggle all 3 hygiene switches ON!', physicalAction: 'Challenge: When is handwashing most important during the day?' },
          { id: 'h_teeth', num: 2, icon: '🧪', title: 'pH Slider Balance Lab', sub: 'Slide the pH dial to 6.5 or higher to protect enamel', water: 'from-teal-700 to-slate-900', kiriPrompt: 'Move the pH slider into the safe zone!', physicalAction: 'Challenge: What habits protect teeth after sweet snacks?' },
          { id: 'h_cough', num: 3, icon: '📋', title: 'Containment Step Sequencer', sub: 'Order the 4 steps when someone feels sick at school', water: 'from-amber-600 to-stone-900', kiriPrompt: 'Tap steps 1 to 4 in order!', physicalAction: 'Challenge: How do you help a classmate who feels unwell?' },
          { id: 'h_fuel', num: 4, icon: '💧', title: 'Hydration & Meal Dial Lab', sub: 'Slide water cups to 7+ and toggle Balanced Meals ON', water: 'from-emerald-700 to-slate-900', kiriPrompt: 'Set the water slider to 7+ and flip Balanced Meals ON!', physicalAction: 'Challenge: Why is regular hydration helpful during sports?' },
          { id: 'h_mosquito', num: 5, icon: '🎯', title: 'Spot-the-Trap Yard Scan', sub: 'Flag all 3 water traps and leave the safe item alone', water: 'from-rose-700 to-slate-900', kiriPrompt: 'Flag the 3 standing-water traps!', physicalAction: 'Challenge: How can students help keep school grounds clean?' },
          { id: 'h_quiz', num: 6, icon: '👑', title: 'Level 3 Quiz & Award', sub: '8 questions about this subject + certificate', water: 'from-teal-800 to-slate-950', kiriPrompt: 'Solve all 8 Level 3 questions to earn your award!' }
        ]
      };

      const BOUNDARIES_CARDS_BY_LEVEL = {
        1: [
          { id: 'b_bubble', num: 1, icon: '🫧', title: 'Personal Space Bubble Slider', sub: 'Slide to find comfortable arm’s-length space', water: 'from-indigo-500 to-blue-600', kiriPrompt: 'Move the slider to find comfortable arm’s-length space!', physicalAction: 'Movement: Stretch your arms out gently to feel your space bubble!' },
          { id: 'b_consent', num: 2, icon: '🤗', title: 'Ask Permission First', sub: 'Practice asking before hugging & respecting "No"', water: 'from-sky-500 to-cyan-600', kiriPrompt: 'Ask first and respect a friend’s answer!', physicalAction: 'Movement: Practice asking politely before high-fiving or sharing!' },
          { id: 'b_redflags', num: 3, icon: '✋', title: 'Happy Surprise vs. Unsafe Secret', sub: 'Sort cards & practice saying a strong "NO!"', water: 'from-rose-500 to-pink-600', kiriPrompt: 'Sort happy surprises from unsafe secrets!', physicalAction: 'Movement: Stand tall and say "NO, stop!" in a clear voice!' },
          { id: 'b_helpers', num: 4, icon: '🛡️', title: 'Trusted Adults Circle', sub: 'Connect all 4 trusted helpers to your safety net', water: 'from-purple-500 to-indigo-700', kiriPrompt: 'Tap all 4 trusted adults to add them to your circle!', physicalAction: 'Challenge: Name a trusted adult at school and at home!' },
          { id: 'b_quiz', num: 5, icon: '🏆', title: 'Level 1 Quiz & Award', sub: '8 questions about this subject + printable certificate', water: 'from-indigo-600 to-purple-700', kiriPrompt: 'Answer all 8 questions to earn your certificate!' }
        ],
        2: [
          { id: 'b_bubble', num: 1, icon: '🧭', title: 'Line-Match Boundary Domains', sub: 'Draw lines from scenarios to Physical, Emotional, Property & Digital', water: 'from-indigo-600 to-blue-800', kiriPrompt: 'Draw a line from each scenario on the left to its boundary domain on the right!', physicalAction: 'Challenge: Give an example of a digital boundary!' },
          { id: 'b_consent', num: 2, icon: '💬', title: 'Assertive "I-Statement" Builder', sub: 'Build a calm, clear boundary statement in order', water: 'from-cyan-600 to-sky-800', kiriPrompt: 'Tap parts 1, 2, and 3 in order to build a clear boundary statement!', physicalAction: 'Movement: Say your boundary statement in a calm, steady voice!' },
          { id: 'b_redflags', num: 3, icon: '🚨', title: 'Online Red Flag Decoder', sub: 'Spot risky chat requests & take safe action', water: 'from-rose-600 to-pink-800', kiriPrompt: 'Tap the safe response for each risky chat message!', physicalAction: 'Challenge: Why should you never keep secret chats hidden from trusted adults?' },
          { id: 'b_helpers', num: 4, icon: '🏛️', title: 'Helping a Friend Steps', sub: 'Order steps 1 to 4 to support a classmate safely', water: 'from-purple-600 to-indigo-900', kiriPrompt: 'Tap steps 1 to 4 in order to support a friend!', physicalAction: 'Challenge: Who at school can help when a boundary is crossed?' },
          { id: 'b_quiz', num: 5, icon: '🏅', title: 'Level 2 Quiz & Award', sub: '8 questions about this subject + printable certificate', water: 'from-indigo-700 to-purple-900', kiriPrompt: 'Complete all 8 Level 2 questions for your certificate!' }
        ],
        3: [
          { id: 'b_bubble', num: 1, icon: '📏', title: 'Comfort & Respect Dial', sub: 'Slide the boundary dial to 3 and toggle respect rules ON', water: 'from-indigo-700 to-slate-900', kiriPrompt: 'Set the space dial to 3 and flip the respect switches ON!', physicalAction: 'Challenge: How do you notice when someone feels uncomfortable?' },
          { id: 'b_consent', num: 2, icon: '🤝', title: 'Consent & Choice Line-Match', sub: 'Draw lines connecting situations to respectful choices', water: 'from-cyan-700 to-slate-900', kiriPrompt: 'Draw lines to match each situation with a respectful choice!', physicalAction: 'Challenge: Why is it okay for someone to change their mind?' },
          { id: 'b_redflags', num: 3, icon: '🛡️', title: 'Spot-the-Trap Chat Scan', sub: 'Flag the 3 trap messages and leave the safe one alone', water: 'from-rose-700 to-slate-900', kiriPrompt: 'Flag all 3 trap messages in the chat list!', physicalAction: 'Challenge: What steps do you take if someone pressures you online?' },
          { id: 'b_helpers', num: 4, icon: '🎚️', title: 'Support Network Switches', sub: 'Toggle all 4 trusted support switches ON', water: 'from-purple-700 to-slate-900', kiriPrompt: 'Turn ON all 4 support network switches!', physicalAction: 'Challenge: Keep telling trusted adults until you get help!' },
          { id: 'b_quiz', num: 5, icon: '👑', title: 'Level 3 Quiz & Award', sub: '8 questions about this subject + certificate', water: 'from-indigo-800 to-slate-950', kiriPrompt: 'Solve all 8 Level 3 questions to earn your award!' }
        ]
      };

      [1,2,3].forEach(level => {
        const cards = BOUNDARIES_CARDS_BY_LEVEL[level];
        const quiz = cards.find(card => card.id === 'b_quiz');
        quiz.num = 6;
        cards.splice(cards.indexOf(quiz), 0, { id:'b_touch', num:5, icon:'🛡️', title:'Good Touch, Bad Touch & Your Choice', sub:'Learn about touch, privacy and trusted adults', water:'from-violet-500 to-indigo-600', kiriPrompt:'Your body belongs to you.', physicalAction:'You can talk to a trusted adult if anything worries you.' });
      });

      const ROAD_CARDS_BY_LEVEL = {};
      [1,2,3].forEach(level => {
        const h = HYGIENE_CARDS_BY_LEVEL[level], quiz = h.find(c => c.id === 'h_quiz');
        quiz.num=7; h.splice(h.indexOf(quiz),0,{id:'h_sun',num:6,icon:'☀️',title:'Sun Safety',sub:'Hat, sunscreen and shade',water:'from-amber-400 to-orange-500',kiriPrompt:'Let’s get ready for the sun!'});
        ROAD_CARDS_BY_LEVEL[level] = [
          {id:'r_cross',num:1,icon:'🚶',title:'Crossing Quest',sub:'Practise safer crossing',water:'from-sky-400 to-blue-600',kiriPrompt:'Stop, look and listen!'},
          {id:'r_helmet',num:2,icon:'🪖',title:'Helmet Hero',sub:'Get ready for a safer ride',water:'from-amber-400 to-orange-500',kiriPrompt:'Let’s check our helmet!'},
          {id:'r_signs',num:3,icon:'🚦',title:'Traffic Signals',sub:'Learn to watch the road',water:'from-emerald-400 to-teal-600',kiriPrompt:'Look carefully at the road!'},
          {id:'r_quiz',num:4,icon:'🏆',title:'Road Safety Quiz & Award',sub:'Test your road safety skills',water:'from-violet-500 to-indigo-600',kiriPrompt:'Ready for the road safety quiz?'}
        ];
      });

      function getCurrentCards() {
        const lvl = normalizeLvl(state.currentLevel);
        if (state.activeSection === 'english' || state.activeSection === 'maths' || state.activeSection.startsWith('custom_subject_')) return [];
        if (state.activeSection === 'hygiene') return HYGIENE_CARDS_BY_LEVEL[lvl];
        if (state.activeSection === 'road') return ROAD_CARDS_BY_LEVEL[lvl];
        if (state.activeSection === 'boundaries') return BOUNDARIES_CARDS_BY_LEVEL[lvl];
        return TECH_CARDS_BY_LEVEL[lvl];
      }

      /* ======================================================================
         6. UNIFORM ACTIVITY BOARD (MAP VIEW)
         ====================================================================== */
      function renderAdventureMap(stage) {
        const sec = state.activeSection;
        const lvl = normalizeLvl(state.currentLevel);
        const lvlMeta = LEVEL_META[lvl];
        const cards = getCurrentCards();
        const completed = getCompleted();

        const meta = sec === 'road'
          ? { heading: `Road Safety • ${lvlMeta.label}`, sub: lvlMeta.desc, border: 'border-amber-200' }
          : sec === 'hygiene'
          ? { heading: `Health & Hygiene • ${lvlMeta.label}`, sub: lvlMeta.desc, border: 'border-emerald-200' }
          : sec === 'boundaries'
          ? { heading: `Personal Boundaries • ${lvlMeta.label}`, sub: lvlMeta.desc, border: 'border-indigo-200' }
          : { heading: `Digital Tech • ${lvlMeta.label}`, sub: lvlMeta.desc, border: 'border-sky-200' };

        stage.innerHTML = `
          <div class="bg-white rounded-3xl border-2 ${meta.border} shadow-sm p-6 sm:p-9">
            <div class="flex flex-wrap items-center justify-between gap-4 pb-6 mb-7 border-b border-slate-100">
              <div>
                <h2 class="font-title font-bold text-2xl sm:text-3xl text-slate-900">${meta.heading}</h2>
                <p class="text-xs sm:text-sm font-bold text-slate-600 mt-1">${meta.sub}</p>
              </div>
              <div class="flex items-center gap-3">
                <div class="bg-amber-50 border border-amber-300 px-4 py-2.5 rounded-xl font-title font-bold text-xs sm:text-sm text-amber-900">
                  ⭐ ${completed.length} / ${cards.length} Done
                </div>
                <button type="button" onclick="resetCurrentLevelProgress()" class="btn-toy min-h-[44px] px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-rose-50 border border-slate-300 hover:border-rose-300 text-slate-700 hover:text-rose-700 font-title font-bold text-xs sm:text-sm flex items-center gap-1.5">
                  <span>🔄</span>
                  <span>Reset</span>
                </button>
              </div>
            </div>

            <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              ${cards.map(isl => {
                const done = completed.includes(isl.id);
                return `
                  <button type="button" onclick="openModule('${isl.id}')" class="btn-toy text-left rounded-2xl border-2 ${done ? 'border-emerald-400 bg-emerald-50/40' : 'border-slate-200 bg-white hover:border-sky-400'} overflow-hidden flex flex-col justify-between transition-all group">
                    <div class="w-full bg-gradient-to-br ${isl.water} p-6 text-white">
                      <div class="flex items-center justify-between mb-3">
                        <span class="w-10 h-10 rounded-xl bg-white/25 font-title font-bold text-base flex items-center justify-center">${isl.num}</span>
                        <span class="text-3xl">${isl.icon}</span>
                      </div>
                      <div class="font-title font-bold text-xl leading-snug">${FRESH_GAMES[isl.id+':'+lvl]?.title || (isl.id === 'h_cough' && lvl === 2 ? 'Two Truths & One Lie' : isl.title)}</div>
                    </div>
                    <div class="px-6 py-4 flex items-center justify-between gap-3 bg-white">
                      <div class="text-xs sm:text-sm font-bold text-slate-700 leading-snug">${FRESH_GAMES[isl.id+':'+lvl]?.prompt || (isl.id === 'h_cough' && lvl === 2 ? 'Spot the lie in each round' : isl.sub)}</div>
                      <span class="shrink-0 px-3.5 py-2 rounded-xl text-xs font-title font-bold ${done ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-100 text-slate-700 group-hover:bg-sky-100 group-hover:text-sky-800'}">
                        ${done ? 'Done ✓' : 'Start →'}
                      </span>
                    </div>
                  </button>
                `;
              }).join('')}
            </div>
          </div>
        `;
      }

      /* ======================================================================
         7. LINE-MATCHING ENGINE (DRAW LINES BETWEEN LEFT & RIGHT BOXES)
         ====================================================================== */
      let lineMatchConfig = null;
      let lineMatchSelectedLeft = null;
      let lineMatchPairs = {};

      function setupLineMatch(config, onCompleteFn) {
        lineMatchConfig = Object.assign({}, config, { onComplete: onCompleteFn });
        lineMatchSelectedLeft = null;
        lineMatchPairs = {};
      }

      function renderLineMatchHtml() {
        if (!lineMatchConfig) return '';
        const { leftItems, rightItems, accentBorder = 'border-indigo-300', accentBg = 'bg-indigo-50/70' } = lineMatchConfig;
        const matchedCount = Object.keys(lineMatchPairs).length;

        return `
          <div id="line-match-wrapper" class="relative ${accentBg} border-2 ${accentBorder} rounded-3xl p-5 sm:p-7">
            <svg id="line-match-svg" class="pointer-events-none absolute inset-0 w-full h-full z-10 overflow-visible"></svg>
            <div class="relative z-20 grid grid-cols-1 md:grid-cols-2 gap-6 sm:gap-10">
              <div class="space-y-3.5">
                <div class="font-title font-bold text-xs uppercase tracking-wider text-slate-600 mb-1">1. Tap a Left Box</div>
                ${leftItems.map(item => {
                  const isConnected = !!lineMatchPairs[item.id];
                  const isSelected = lineMatchSelectedLeft === item.id;
                  return `
                    <button id="lm-left-${item.id}" type="button" onclick="lmSelectLeft('${item.id}')"
                      class="btn-toy min-h-[64px] w-full p-4 rounded-2xl border-2 text-left flex items-center justify-between gap-3 ${isSelected ? 'bg-amber-100 border-amber-500 ring-4 ring-amber-200' : isConnected ? 'bg-sky-50 border-sky-500' : 'bg-white border-slate-300 hover:border-sky-400'}">
                      <span class="font-title font-bold text-sm sm:text-base text-slate-900">${item.icon ? item.icon + ' ' : ''}${item.label}</span>
                      <span class="w-4 h-4 rounded-full shrink-0 border-2 ${isConnected ? 'bg-sky-600 border-sky-800' : 'bg-white border-slate-400'}"></span>
                    </button>
                  `;
                }).join('')}
              </div>

              <div class="space-y-3.5">
                <div class="font-title font-bold text-xs uppercase tracking-wider text-slate-600 mb-1">2. Tap Its Matching Right Box</div>
                ${rightItems.map(rItem => {
                  const connectedLeftId = Object.keys(lineMatchPairs).find(k => lineMatchPairs[k] === rItem.id);
                  const isConnected = !!connectedLeftId;
                  return `
                    <button id="lm-right-${rItem.id}" type="button" onclick="lmConnectRight('${rItem.id}')"
                      class="btn-toy min-h-[64px] w-full p-4 rounded-2xl border-2 text-left flex items-center gap-3 ${isConnected ? 'bg-sky-50 border-sky-500' : 'bg-white border-slate-300 hover:border-emerald-500'}">
                      <span class="w-4 h-4 rounded-full shrink-0 border-2 ${isConnected ? 'bg-emerald-600 border-emerald-800' : 'bg-white border-slate-400'}"></span>
                      <span class="font-title font-bold text-sm sm:text-base text-slate-900">${rItem.icon ? rItem.icon + ' ' : ''}${rItem.label}</span>
                    </button>
                  `;
                }).join('')}
              </div>
            </div>
            <div class="relative z-20 mt-5 text-center font-title font-bold text-xs sm:text-sm text-slate-700">
              Lines Connected: ${matchedCount} / ${leftItems.length}
            </div>
          </div>
        `;
      }

      function drawLineMatchSvg() {
        const wrapper = document.getElementById('line-match-wrapper');
        const svg = document.getElementById('line-match-svg');
        if (!wrapper || !svg || !lineMatchConfig) return;

        const wRect = wrapper.getBoundingClientRect();
        svg.setAttribute('viewBox', `0 0 ${wRect.width} ${wRect.height}`);
        const colors = ['#0284c7', '#059669', '#7c3aed', '#d97706', '#e11d48', '#0d9488'];
        let pathsHtml = '';
        let idx = 0;

        Object.entries(lineMatchPairs).forEach(([leftId, rightId]) => {
          const lEl = document.getElementById(`lm-left-${leftId}`);
          const rEl = document.getElementById(`lm-right-${rightId}`);
          if (lEl && rEl) {
            const lRect = lEl.getBoundingClientRect();
            const rRect = rEl.getBoundingClientRect();
            const x1 = lRect.right - wRect.left - 8;
            const y1 = lRect.top + lRect.height / 2 - wRect.top;
            const x2 = rRect.left - wRect.left + 8;
            const y2 = rRect.top + rRect.height / 2 - wRect.top;
            const cx = (x1 + x2) / 2;
            const stroke = colors[idx % colors.length];
            pathsHtml += `
              <path d="M ${x1} ${y1} C ${cx} ${y1}, ${cx} ${y2}, ${x2} ${y2}"
                    fill="none" stroke="#ffffff" stroke-width="7" stroke-linecap="round" opacity="0.85" />
              <path d="M ${x1} ${y1} C ${cx} ${y1}, ${cx} ${y2}, ${x2} ${y2}"
                    fill="none" stroke="${stroke}" stroke-width="4.5" stroke-linecap="round" />
            `;
            idx++;
          }
        });
        svg.innerHTML = pathsHtml;
      }

      function lmSelectLeft(leftId) {
        if (lineMatchPairs[leftId]) return;
        playSound('click');
        lineMatchSelectedLeft = lineMatchSelectedLeft === leftId ? null : leftId;
        renderActiveStage();
        requestAnimationFrame(drawLineMatchSvg);
      }

      function lmConnectRight(rightId) {
        if (!lineMatchSelectedLeft) {
          playSound('boing');
          showToast('Tap a left box first, then tap its matching right box!');
          return;
        }
        const leftObj = lineMatchConfig.leftItems.find(x => x.id === lineMatchSelectedLeft);
        if (leftObj && leftObj.matchId === rightId) {
          lineMatchPairs[lineMatchSelectedLeft] = rightId;
          lineMatchSelectedLeft = null;
          playSound('pop');
          triggerKiriReaction('good');
          if (Object.keys(lineMatchPairs).length >= lineMatchConfig.leftItems.length && typeof lineMatchConfig.onComplete === 'function') {
            lineMatchConfig.onComplete();
          }
          renderActiveStage();
          requestAnimationFrame(drawLineMatchSvg);
        } else {
          playSound('boing');
          triggerKiriReaction('bad');
          lineMatchSelectedLeft = null;
          showToast('Those two boxes do not match—try again!');
          renderActiveStage();
          requestAnimationFrame(drawLineMatchSvg);
        }
      }

      /* ======================================================================
         8. LAB STATE & SHARED HELPERS
         ====================================================================== */
      let labState = {};

      function resetAllLabStates() {
        labState = {
          scrubbedGerms: new Set(),
          brushedTeeth: new Set(),
          isBrushing: false,
          sneezeCaught: 0,
          lunchItems: new Set(),
          yardFixed: new Set(),
          microExperiment: null,
          phLevel: 4.5,
          enamelActions: new Set(),
          airflowFixes: new Set(),
          aedesStages: new Set(),
          scrubSlider: 10,
          touchSwitches: {},
          acidSlider: 4.5,
          containmentStep: 0,
          energySlider: 3,
          focusSwitch: false,
          trapFlags: {},
          bubbleDist: 1,
          consentStep: 0,
          secretSorted: {},
          selectedSecret: null,
          trustedAdults: new Set(),
          iStatementParts: [],
          redFlagChecked: new Set(),
          bystanderStep: 0,
          comfortSlider: 1,
          respectSwitches: {},
          chatTrapFlags: {},
          networkSwitches: {},
          techFanSlider: 20,
          techSwitches: {},
          printCopies: 1,
          printColor: true,
          printDone: false,
          privacySwitches: {}
        };
        lineMatchConfig = null;
        lineMatchSelectedLeft = null;
        lineMatchPairs = {};

        poppedBubbles = new Set();
        eggTaps = [0, 0, 0];
        selectedSortItem = null;
        sortedItems = {};
        selectedPictureId = null;
        printedPictureId = null;
        isPrintingNow = false;
        l2SelectedFolder = null;
        l2SortedFiles = {};
        l2TaskIndex = 0;
        l2ShortcutClipboard = '';
        l2ShortcutDone = [];
        l2EditorLines = ['Welcome to Handa Academy!', 'Today we are learning real computer shortcuts.'];
        l2TestPassword = '';
        l2PhishChoices = {};
        bossIdx = 0;
        battleWordIdx = 0;
        battleCharIdx = 0;
        kiriHp = 100;
        monsterHp = 100;
        attackAnim = null;
        clearTimeout(window._battleAnimTimer);
        activeQuizSession = [];
        quizIdx = 0;
        selectedQuizOption = null;
        quizFinished = false;
        secQuizIdx = 0;
        secQuizOption = null;
        secQuizFinished = false;
      }

      function renderPhysicalBanner(card) {
        if (!card || !card.physicalAction) return '';
        return `
          <div class="bg-amber-50 border-2 border-amber-300 rounded-2xl px-5 py-3.5 mb-6 flex items-center gap-3.5">
            <span class="text-2xl shrink-0">🤸</span>
            <div class="text-xs sm:text-sm font-bold text-amber-950">${card.physicalAction}</div>
          </div>
        `;
      }

      function renderCompletionFooter(id, msg) {
        if (!getCompleted().includes(id)) return '';
        return `
          <div class="mt-7 pt-5 border-t-2 border-slate-100 flex flex-wrap items-center justify-between gap-4">
            <span class="font-title font-bold text-base sm:text-lg text-emerald-700">🎉 ${msg}</span>
            <button type="button" onclick="goToNextIsland('${id}')" class="btn-toy min-h-[52px] px-9 py-3.5 rounded-2xl bg-emerald-600 hover:bg-emerald-500 border-2 border-emerald-800 text-white font-title font-bold text-lg">Next Mission →</button>
          </div>
        `;
      }

      /* ======================================================================
         9. HEALTH & HYGIENE (LEVEL 1, LEVEL 2 WITH LINE-MATCH, LEVEL 3)
         ====================================================================== */
      function renderHygieneLevel1(stage, id) {
        const card = getCurrentCards().find(c => c.id === id);

        if (id === 'h_wash') {
          const spots = ['Left Palm', 'Right Palm', 'Between Fingers', 'Back of Hands', 'Thumbs', 'Fingertips'];
          const count = labState.scrubbedGerms.size;
          if (count >= 6) completeIsland('h_wash');

          stage.innerHTML = `
            <div class="bg-white/95 rounded-[2rem] border-4 border-sky-400 shadow-toy-lg p-6 sm:p-9">
              <div class="flex flex-wrap items-center justify-between gap-4 mb-5">
                <div>
                  <h2 class="font-title font-bold text-2xl sm:text-3xl text-sky-900">1. 20-Second Handwash Scrub (${count}/6 Zones)</h2>
                  <p class="text-sm font-bold text-slate-600">Tap all 6 hand zones. In real life, scrub with soap for at least 20 seconds!</p>
                </div>
                <button type="button" onclick="goHome()" class="btn-toy min-h-[48px] px-5 py-3 rounded-2xl bg-slate-100 border-2 border-slate-300 font-title font-bold text-sm">← Board</button>
              </div>
              ${renderPhysicalBanner(card)}

              <div class="bg-sky-50 border-2 border-sky-200 rounded-3xl p-6 sm:p-8">
                <div class="flex items-center justify-between mb-3">
                  <span class="font-title font-bold text-base text-sky-950">🧼 Hand zones: ${count} / 6</span>
                  <span class="font-title font-bold text-sm px-3.5 py-1 rounded-full bg-white text-sky-800 border border-sky-200">${count >= 6 ? 'All 6 Scrubbed!' : 'Tap Each Zone'}</span>
                </div>
                <div class="w-full h-4 bg-white rounded-full overflow-hidden border border-sky-200 mb-6">
                  <div class="h-full bg-gradient-to-r from-sky-400 to-blue-600 transition-all duration-300" style="width:${(count / 6) * 100}%"></div>
                </div>

                <div class="grid grid-cols-2 sm:grid-cols-3 gap-4">
                  ${spots.map((label, idx) => {
                    const clean = labState.scrubbedGerms.has(idx);
                    return `
                      <button type="button" onclick="hygL1Scrub(${idx})" class="btn-toy min-h-[116px] p-5 rounded-3xl border-2 text-center ${clean ? 'bg-slate-100 border-slate-400' : 'bg-white border-sky-300 hover:border-sky-500'}">
                        <div class="text-4xl mb-2">${clean ? '🫧' : '🦠'}</div>
                        <div class="font-title font-bold text-base text-slate-900">${label}</div>
                        <div class="text-xs font-bold mt-1 text-slate-600">${clean ? 'Scrubbed' : 'Tap to scrub'}</div>
                      </button>
                    `;
                  }).join('')}
                </div>
              </div>
              ${renderCompletionFooter('h_wash', 'All 6 Hand Zones Scrubbed!')}
            </div>
          `;
          return;
        }

        if (id === 'h_teeth') {
          const count = labState.brushedTeeth.size;
          if (count >= 8) completeIsland('h_teeth');

          stage.innerHTML = `
            <div class="bg-white/95 rounded-[2rem] border-4 border-teal-400 shadow-toy-lg p-6 sm:p-9">
              <div class="flex flex-wrap items-center justify-between gap-4 mb-5">
                <div>
                  <h2 class="font-title font-bold text-2xl sm:text-3xl text-teal-900">2. Interactive Toothbrush Sweeper (${count}/8 Teeth)</h2>
                  <p class="text-sm font-bold text-slate-600">Hold down and drag (or tap) across all 8 teeth!</p>
                </div>
                <button type="button" onclick="goHome()" class="btn-toy min-h-[48px] px-5 py-3 rounded-2xl bg-slate-100 border-2 border-slate-300 font-title font-bold text-sm">← Board</button>
              </div>
              ${renderPhysicalBanner(card)}

              <div class="bg-rose-50 border-2 border-rose-200 rounded-[2rem] p-6 sm:p-8 text-center select-none"
                   onpointerdown="hygL1BrushStart(event)" onpointermove="hygL1BrushMove(event)" onpointerup="hygL1BrushEnd()" onpointerleave="hygL1BrushEnd()">
                <div class="inline-block bg-white px-4 py-1.5 rounded-full border border-rose-200 font-title font-bold text-sm text-teal-900 mb-6">
                  🪥 Brushed Teeth: ${count} / 8
                </div>

                <div class="max-w-xl mx-auto bg-rose-200/70 rounded-[2.5rem] p-6 border-2 border-rose-300 space-y-5">
                  <div class="grid grid-cols-4 gap-3">
                    ${[0, 1, 2, 3].map(i => {
                      const clean = labState.brushedTeeth.has(i);
                      return `
                        <button type="button" data-tooth-idx="${i}" onclick="hygL1TapTooth(${i})" class="min-h-[96px] rounded-b-3xl rounded-t-xl border-2 flex flex-col items-center justify-center ${clean ? 'bg-white border-slate-400' : 'bg-amber-100 border-amber-400'}">
                          <span class="text-3xl pointer-events-none">🦷</span>
                          <span class="text-xs font-bold mt-1 pointer-events-none text-slate-700">${clean ? 'Brushed' : 'Brush'}</span>
                        </button>
                      `;
                    }).join('')}
                  </div>

                  <div class="grid grid-cols-4 gap-3">
                    ${[4, 5, 6, 7].map(i => {
                      const clean = labState.brushedTeeth.has(i);
                      return `
                        <button type="button" data-tooth-idx="${i}" onclick="hygL1TapTooth(${i})" class="min-h-[96px] rounded-t-3xl rounded-b-xl border-2 flex flex-col items-center justify-center ${clean ? 'bg-white border-slate-400' : 'bg-amber-100 border-amber-400'}">
                          <span class="text-3xl pointer-events-none">🦷</span>
                          <span class="text-xs font-bold mt-1 pointer-events-none text-slate-700">${clean ? 'Brushed' : 'Brush'}</span>
                        </button>
                      `;
                    }).join('')}
                  </div>
                </div>
              </div>
              ${renderCompletionFooter('h_teeth', 'All 8 Teeth Brushed!')}
            </div>
          `;
          return;
        }

        if (id === 'h_cough') {
          const scenarios = [
            { title: 'Moment 1: A sudden sneeze in the hallway!', prompt: 'How do you cover a sudden sneeze?' },
            { title: 'Moment 2: A cough while sitting at your desk!', prompt: 'What should you use when coughing or sneezing?' },
            { title: 'Moment 3: After throwing away a tissue!', prompt: 'What is the clean step to finish?' }
          ];
          const cur = Math.min(labState.sneezeCaught, 2);
          const done = labState.sneezeCaught >= 3;
          if (done) completeIsland('h_cough');

          stage.innerHTML = `
            <div class="bg-white/95 rounded-[2rem] border-4 border-amber-400 shadow-toy-lg p-6 sm:p-9">
              <div class="flex flex-wrap items-center justify-between gap-4 mb-5">
                <div>
                  <h2 class="font-title font-bold text-2xl sm:text-3xl text-amber-900">3. Sneeze &amp; Cough Shield (${labState.sneezeCaught}/3)</h2>
                  <p class="text-sm font-bold text-slate-600">Pick the best action for each moment!</p>
                </div>
                <button type="button" onclick="goHome()" class="btn-toy min-h-[48px] px-5 py-3 rounded-2xl bg-slate-100 border-2 border-slate-300 font-title font-bold text-sm">← Board</button>
              </div>
              ${renderPhysicalBanner(card)}

              <div class="bg-amber-50 border-2 border-amber-200 rounded-3xl p-6 sm:p-8 max-w-2xl mx-auto text-center">
                ${done ? `
                  <div class="text-6xl mb-3">🛡️</div>
                  <h3 class="font-title font-bold text-2xl text-slate-900">All 3 Moments Complete!</h3>
                ` : `
                  <div class="text-5xl mb-3">🤧</div>
                  <h3 class="font-title font-bold text-xl text-slate-900">${scenarios[cur].title}</h3>
                  <p class="text-sm font-bold text-amber-900 mt-1 mb-6">${scenarios[cur].prompt}</p>
                  <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <button type="button" onclick="hygL1CatchSneeze('elbow')" class="btn-toy min-h-[92px] p-5 rounded-2xl bg-white border-2 border-slate-300 hover:border-amber-500 text-center">
                      <div class="text-4xl mb-2">💪</div>
                      <div class="font-title font-bold text-base">Bent Elbow</div>
                    </button>
                    <button type="button" onclick="hygL1CatchSneeze('tissue')" class="btn-toy min-h-[92px] p-5 rounded-2xl bg-white border-2 border-slate-300 hover:border-amber-500 text-center">
                      <div class="text-4xl mb-2">🧻</div>
                      <div class="font-title font-bold text-base">Tissue &amp; Bin</div>
                    </button>
                    <button type="button" onclick="hygL1CatchSneeze('wash')" class="btn-toy min-h-[92px] p-5 rounded-2xl bg-white border-2 border-slate-300 hover:border-amber-500 text-center">
                      <div class="text-4xl mb-2">🧼</div>
                      <div class="font-title font-bold text-base">Wash with Soap</div>
                    </button>
                  </div>
                `}
              </div>
              ${renderCompletionFooter('h_cough', 'Sneeze & Cough Shield Complete!')}
            </div>
          `;
          return;
        }

        if (id === 'h_fuel') {
          const foods = [
            { id: 'water', icon: '💧', name: 'Clean Water', good: true },
            { id: 'mango', icon: '🥭', name: 'Ripe Mango', good: true },
            { id: 'fish', icon: '🐟', name: 'Fish & Rice', good: true },
            { id: 'greens', icon: '🥬', name: 'Leafy Greens', good: true },
            { id: 'puddle', icon: '🚱', name: 'Dirty Water', good: false },
            { id: 'soda', icon: '🥤', name: 'Sweet Soda', good: false }
          ];
          const count = labState.lunchItems.size;
          if (count >= 4) completeIsland('h_fuel');

          stage.innerHTML = `
            <div class="bg-white/95 rounded-[2rem] border-4 border-emerald-400 shadow-toy-lg p-6 sm:p-9">
              <div class="flex flex-wrap items-center justify-between gap-4 mb-5">
                <div>
                  <h2 class="font-title font-bold text-2xl sm:text-3xl text-emerald-900">4. Pack Kiri’s Lunchbox (${count}/4 Items)</h2>
                  <p class="text-sm font-bold text-slate-600">Drag or tap 4 healthy foods and clean water into the lunchbox!</p>
                </div>
                <button type="button" onclick="goHome()" class="btn-toy min-h-[48px] px-5 py-3 rounded-2xl bg-slate-100 border-2 border-slate-300 font-title font-bold text-sm">← Board</button>
              </div>
              ${renderPhysicalBanner(card)}

              <div class="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
                <div class="lg:col-span-7 grid grid-cols-2 sm:grid-cols-3 gap-4">
                  ${foods.map(f => {
                    const packed = labState.lunchItems.has(f.id);
                    return `
                      <div draggable="${!packed}" ondragstart="hygL1DragFood(event, '${f.id}', ${f.good})" onclick="hygL1PickFood('${f.id}', ${f.good})"
                           class="btn-toy min-h-[88px] p-4 rounded-2xl border-2 text-center select-none ${packed ? 'opacity-30 bg-slate-100 border-slate-200 pointer-events-none' : 'bg-white border-slate-300 hover:border-emerald-500'}">
                        <div class="text-4xl mb-1.5 pointer-events-none">${f.icon}</div>
                        <div class="font-title font-bold text-sm text-slate-900 pointer-events-none">${f.name}</div>
                      </div>
                    `;
                  }).join('')}
                </div>

                <div ondragover="event.preventDefault()" ondrop="hygL1DropFood(event)" class="lg:col-span-5 bg-emerald-50 border-3 border-dashed border-emerald-400 rounded-3xl p-6 text-center min-h-[240px] flex flex-col justify-between">
                  <div>
                    <div class="text-4xl mb-1">🍱</div>
                    <h3 class="font-title font-bold text-xl text-emerald-950">School Lunchbox</h3>
                    <p class="text-xs font-bold text-emerald-800">Drop or tap 4 nutritious items here</p>
                  </div>
                  <div class="grid grid-cols-2 gap-2.5 my-4">
                    ${[0, 1, 2, 3].map(slotIdx => {
                      const arr = Array.from(labState.lunchItems);
                      const fId = arr[slotIdx];
                      const item = foods.find(x => x.id === fId);
                      return `
                        <div class="min-h-[56px] rounded-2xl border-2 ${item ? 'bg-white border-slate-400 text-slate-900' : 'bg-white/60 border-emerald-200 text-slate-400'} flex items-center justify-center gap-2 font-title font-bold text-xs px-2">
                          ${item ? `<span class="text-xl">${item.icon}</span><span>${item.name}</span>` : 'Slot'}
                        </div>
                      `;
                    }).join('')}
                  </div>
                </div>
              </div>
              ${renderCompletionFooter('h_fuel', 'Lunchbox Packed!')}
            </div>
          `;
          return;
        }

        if (id === 'h_mosquito') {
          const spots = [
            { before: '🏺 Open Water Jar', after: '🏺 Covered Jar' },
            { before: '🪴 Pot with Standing Water', after: '🪴 Drained Pot' },
            { before: '🛞 Tire Holding Rainwater', after: '🛞 Cleared Tire' },
            { before: '🛏️ Bed Without Net', after: '🛏️ Net in Place' }
          ];
          const count = labState.yardFixed.size;
          if (count >= 4) completeIsland('h_mosquito');

          stage.innerHTML = `
            <div class="bg-white/95 rounded-[2rem] border-4 border-rose-400 shadow-toy-lg p-6 sm:p-9">
              <div class="flex flex-wrap items-center justify-between gap-4 mb-5">
                <div>
                  <h2 class="font-title font-bold text-2xl sm:text-3xl text-rose-900">5. Dengue Yard Patrol (${count}/4)</h2>
                  <p class="text-sm font-bold text-slate-600">Tap each standing-water spot to fix it!</p>
                </div>
                <button type="button" onclick="goHome()" class="btn-toy min-h-[48px] px-5 py-3 rounded-2xl bg-slate-100 border-2 border-slate-300 font-title font-bold text-sm">← Board</button>
              </div>
              ${renderPhysicalBanner(card)}

              <div class="grid grid-cols-1 sm:grid-cols-2 gap-5">
                ${spots.map((sp, idx) => {
                  const fixed = labState.yardFixed.has(idx);
                  return `
                    <button type="button" onclick="hygL1FixYard(${idx})" class="btn-toy min-h-[88px] p-6 rounded-3xl border-2 text-left flex items-center justify-between ${fixed ? 'bg-slate-100 border-slate-400' : 'bg-rose-50/70 border-rose-300 hover:bg-white'}">
                      <div>
                        <div class="font-title font-bold text-lg text-slate-900">${fixed ? sp.after : sp.before}</div>
                        <div class="text-xs font-bold mt-1 text-slate-600">${fixed ? 'Checked' : 'Tap to fix'}</div>
                      </div>
                      <span class="text-2xl">${fixed ? '✓' : '⚠️'}</span>
                    </button>
                  `;
                }).join('')}
              </div>
              ${renderCompletionFooter('h_mosquito', 'Yard Patrol Complete!')}
            </div>
          `;
          return;
        }
      }

      function renderHygieneLevel2(stage, id) {
        const card = getCurrentCards().find(c => c.id === id);

        if (id === 'h_wash') {
          const testedBoth = labState.microExperiment === 'done';
          if (testedBoth) completeIsland('h_wash');
          stage.innerHTML = `
            <div class="bg-white/95 rounded-[2rem] border-4 border-blue-500 shadow-toy-lg p-6 sm:p-9">
              <div class="flex flex-wrap items-center justify-between gap-4 mb-5">
                <div>
                  <h2 class="font-title font-bold text-2xl sm:text-3xl text-blue-950">1. Water vs. Soap Lab</h2>
                  <p class="text-sm font-bold text-slate-600">Try both handwashing trials to compare results!</p>
                </div>
                <button type="button" onclick="goHome()" class="btn-toy min-h-[48px] px-5 py-3 rounded-2xl bg-slate-100 border-2 border-slate-300 font-title font-bold text-sm">← Board</button>
              </div>
              ${renderPhysicalBanner(card)}

              <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
                <button type="button" onclick="hygL2RunMicro('water')" class="btn-toy min-h-[140px] p-6 rounded-3xl border-2 text-left ${labState.microExperiment === 'water' ? 'bg-amber-50 border-amber-500' : 'bg-slate-50 border-slate-300'}">
                  <div class="text-4xl mb-2">💧</div>
                  <h3 class="font-title font-bold text-xl text-slate-900">Trial A: Quick Water Rinse</h3>
                  <p class="text-xs sm:text-sm font-bold text-slate-600 mt-1">Water alone leaves oils and germs behind more easily.</p>
                  ${labState.microExperiment === 'water' ? `<div class="mt-4 p-3 rounded-2xl bg-amber-100 text-amber-950 font-bold text-xs">Observation: Oils &amp; germs stay behind without soap.</div>` : ''}
                </button>

                <button type="button" onclick="hygL2RunMicro('soap')" class="btn-toy min-h-[140px] p-6 rounded-3xl border-2 text-left ${testedBoth ? 'bg-slate-100 border-slate-400' : 'bg-slate-50 border-slate-300'}">
                  <div class="text-4xl mb-2">🧼</div>
                  <h3 class="font-title font-bold text-xl text-slate-900">Trial B: 20-Second Soap Scrub</h3>
                  <p class="text-xs sm:text-sm font-bold text-slate-600 mt-1">Soap lifts oils and germs so rinsing washes them away.</p>
                  ${testedBoth ? `<div class="mt-4 p-3 rounded-2xl bg-sky-100 text-sky-950 font-bold text-xs">Observation: Soap scrub + rinse clears germs effectively.</div>` : ''}
                </button>
              </div>
              ${renderCompletionFooter('h_wash', 'Water vs. Soap Lab Complete!')}
            </div>
          `;
          return;
        }

        if (id === 'h_teeth') {
          const actions = [
            { id: 'rinse', icon: '💧', label: 'Rinse with Clean Water After Sweets', delta: 0.8 },
            { id: 'floss', icon: '🧵', label: 'Floss Between Teeth', delta: 0.9 },
            { id: 'fluoride', icon: '🪥', label: 'Brush Gently with Fluoride Paste', delta: 1.0 }
          ];
          const balanced = labState.enamelActions.size >= 3;
          if (balanced) completeIsland('h_teeth');

          stage.innerHTML = `
            <div class="bg-white/95 rounded-[2rem] border-4 border-teal-500 shadow-toy-lg p-6 sm:p-9">
              <div class="flex flex-wrap items-center justify-between gap-4 mb-5">
                <div>
                  <h2 class="font-title font-bold text-2xl sm:text-3xl text-teal-950">2. Enamel Acid &amp; Care Lab (${labState.enamelActions.size}/3)</h2>
                  <p class="text-sm font-bold text-slate-600">Apply all 3 tooth-care steps to restore mouth pH to 7.0!</p>
                </div>
                <button type="button" onclick="goHome()" class="btn-toy min-h-[48px] px-5 py-3 rounded-2xl bg-slate-100 border-2 border-slate-300 font-title font-bold text-sm">← Board</button>
              </div>
              ${renderPhysicalBanner(card)}

              <div class="bg-teal-50 border-2 border-teal-200 rounded-3xl p-6 max-w-2xl mx-auto">
                <div class="flex items-center justify-between mb-3">
                  <span class="font-title font-bold text-lg text-slate-900">Mouth pH: ${labState.phLevel.toFixed(1)}</span>
                  <span class="font-title font-bold text-xs px-3 py-1 rounded-full bg-white text-teal-900 border border-teal-200">${balanced ? 'Balanced (7.2)' : 'Target: 6.5+'}</span>
                </div>
                <div class="w-full h-4 bg-white rounded-full overflow-hidden border border-teal-200 mb-6">
                  <div class="h-full bg-teal-500 transition-all duration-300" style="width:${Math.min(100, (labState.phLevel / 7.2) * 100)}%"></div>
                </div>

                <div class="space-y-3">
                  ${actions.map(a => {
                    const done = labState.enamelActions.has(a.id);
                    return `
                      <button type="button" onclick="hygL2Enamel('${a.id}', ${a.delta})" class="btn-toy min-h-[56px] w-full p-4 rounded-2xl border-2 flex items-center justify-between ${done ? 'bg-slate-100 border-slate-400' : 'bg-white border-slate-300 hover:border-teal-500'}">
                        <span class="font-title font-bold text-base text-slate-900">${a.icon} ${a.label}</span>
                        <span class="font-title font-bold text-xs text-slate-700">${done ? 'Done ✓' : `+${a.delta} pH`}</span>
                      </button>
                    `;
                  }).join('')}
                </div>
              </div>
              ${renderCompletionFooter('h_teeth', 'Enamel Care Lab Complete!')}
            </div>
          `;
          return;
        }

        if (id === 'h_cough') {
          const controls = [
            { id: 'win', icon: '🪟', title: 'Fresh Airflow', desc: 'Open windows when safe for fresh air circulation' },
            { id: 'mask', icon: '😷', title: 'Wear a Mask When Unwell', desc: 'Helps block droplets if coughing or sneezing' },
            { id: 'bottle', icon: '🥤', title: 'Own Cup or Bottle', desc: 'Keep your own drink bottle and avoid sharing' }
          ];
          const done = labState.airflowFixes.size >= 3;
          if (done) completeIsland('h_cough');

          stage.innerHTML = `
            <div class="bg-white/95 rounded-[2rem] border-4 border-orange-500 shadow-toy-lg p-6 sm:p-9">
              <div class="flex flex-wrap items-center justify-between gap-4 mb-5">
                <div>
                  <h2 class="font-title font-bold text-2xl sm:text-3xl text-orange-950">3. Fresh Air &amp; Sharing Lab (${labState.airflowFixes.size}/3)</h2>
                  <p class="text-sm font-bold text-slate-600">Tap all 3 healthy habits to activate them!</p>
                </div>
                <button type="button" onclick="goHome()" class="btn-toy min-h-[48px] px-5 py-3 rounded-2xl bg-slate-100 border-2 border-slate-300 font-title font-bold text-sm">← Board</button>
              </div>
              ${renderPhysicalBanner(card)}

              <div class="grid grid-cols-1 md:grid-cols-3 gap-5">
                ${controls.map(c => {
                  const active = labState.airflowFixes.has(c.id);
                  return `
                    <button type="button" onclick="hygL2Airflow('${c.id}')" class="btn-toy min-h-[140px] p-6 rounded-3xl border-2 text-left ${active ? 'bg-slate-100 border-slate-400' : 'bg-orange-50/60 border-orange-300 hover:bg-white'}">
                      <div class="text-4xl mb-2">${c.icon}</div>
                      <h3 class="font-title font-bold text-lg text-slate-900">${c.title}</h3>
                      <p class="text-xs font-bold text-slate-600 mt-1 mb-3">${c.desc}</p>
                      <span class="inline-block px-3 py-1 rounded-full text-xs font-title font-bold bg-white text-slate-800 border border-slate-300">${active ? 'Active ✓' : 'Tap to Set'}</span>
                    </button>
                  `;
                }).join('')}
              </div>
              ${renderCompletionFooter('h_cough', 'Fresh Air & Sharing Lab Complete!')}
            </div>
          `;
          return;
        }

        if (id === 'h_fuel') {
          if (!lineMatchConfig || lineMatchConfig.id !== 'hyg_l2_fuel') {
            setupLineMatch({
              id: 'hyg_l2_fuel',
              accentBorder: 'border-emerald-300',
              accentBg: 'bg-emerald-50/70',
              leftItems: [
                { id: 'f1', icon: '🐟', label: 'Fish, Beans & Eggs', matchId: 'r_growth' },
                { id: 'f2', icon: '🍚', label: 'Rice, Oats & Fruit', matchId: 'r_energy' },
                { id: 'f3', icon: '🥦', label: 'Greens & Vegetables', matchId: 'r_vitamins' },
                { id: 'f4', icon: '💧', label: 'Clean Drinking Water', matchId: 'r_hydrate' }
              ],
              rightItems: [
                { id: 'r_vitamins', icon: '🛡️', label: 'Vitamins & Fiber for Health' },
                { id: 'r_hydrate', icon: '💦', label: 'Keeps Body & Mind Hydrated' },
                { id: 'r_growth', icon: '💪', label: 'Builds & Repairs Body Tissue' },
                { id: 'r_energy', icon: '⚡', label: 'Gives Steady Daily Energy' }
              ]
            }, () => completeIsland('h_fuel'));
          }

          stage.innerHTML = `
            <div class="bg-white/95 rounded-[2rem] border-4 border-emerald-600 shadow-toy-lg p-6 sm:p-9">
              <div class="flex flex-wrap items-center justify-between gap-4 mb-5">
                <div>
                  <h2 class="font-title font-bold text-2xl sm:text-3xl text-emerald-950">4. Line-Match Nutrition &amp; Fuel</h2>
                  <p class="text-sm font-bold text-slate-600">Tap a left food/drink box, then tap its matching right box to draw a line!</p>
                </div>
                <button type="button" onclick="goHome()" class="btn-toy min-h-[48px] px-5 py-3 rounded-2xl bg-slate-100 border-2 border-slate-300 font-title font-bold text-sm">← Board</button>
              </div>
              ${renderPhysicalBanner(card)}
              ${renderLineMatchHtml()}
              ${renderCompletionFooter('h_fuel', 'Nutrition Line-Match Complete!')}
            </div>
          `;
          requestAnimationFrame(drawLineMatchSvg);
          return;
        }

        if (id === 'h_mosquito') {
          const stages = [
            { step: 1, title: 'Step 1: Eggs', action: 'Cover Water Containers Tightly' },
            { step: 2, title: 'Step 2: Larvae', action: 'Empty & Scrub Standing Water Weekly' },
            { step: 3, title: 'Step 3: Pupae', action: 'Drain Rainwater from Puddles & Pots' },
            { step: 4, title: 'Step 4: Adult Mosquito', action: 'Use Screens & Nets Where Needed' }
          ];
          const doneCount = labState.aedesStages.size;
          if (doneCount >= 4) completeIsland('h_mosquito');

          stage.innerHTML = `
            <div class="bg-white/95 rounded-[2rem] border-4 border-rose-600 shadow-toy-lg p-6 sm:p-9">
              <div class="flex flex-wrap items-center justify-between gap-4 mb-5">
                <div>
                  <h2 class="font-title font-bold text-2xl sm:text-3xl text-rose-950">5. Mosquito Lifecycle Steps (${doneCount}/4)</h2>
                  <p class="text-sm font-bold text-slate-600">Tap steps 1 through 4 in order!</p>
                </div>
                <button type="button" onclick="goHome()" class="btn-toy min-h-[48px] px-5 py-3 rounded-2xl bg-slate-100 border-2 border-slate-300 font-title font-bold text-sm">← Board</button>
              </div>
              ${renderPhysicalBanner(card)}

              <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
                ${stages.map(st => {
                  const done = labState.aedesStages.has(st.step);
                  return `
                    <button type="button" onclick="hygL2BreakStage(${st.step})" class="btn-toy min-h-[96px] p-5 rounded-3xl border-2 text-left ${done ? 'bg-slate-100 border-slate-400' : 'bg-white border-rose-300 hover:border-rose-500'}">
                      <div class="flex items-center justify-between mb-1.5">
                        <span class="font-title font-bold text-xs uppercase tracking-wider text-rose-700">${st.title}</span>
                        <span class="text-base font-title font-bold text-slate-700">${done ? '✓' : 'Step'}</span>
                      </div>
                      <div class="font-title font-bold text-base text-slate-900">${st.action}</div>
                    </button>
                  `;
                }).join('')}
              </div>
              ${renderCompletionFooter('h_mosquito', 'Lifecycle Steps Complete!')}
            </div>
          `;
          return;
        }
      }

      function renderHygieneLevel3(stage, id) {
        const card = getCurrentCards().find(c => c.id === id);

        if (id === 'h_wash') {
          const secs = Number(labState.scrubSlider);
          const sw = labState.touchSwitches || {};
          const swCount = Object.values(sw).filter(Boolean).length;
          if (secs >= 20 && swCount >= 3) completeIsland('h_wash');

          stage.innerHTML = `
            <div class="bg-white/95 rounded-[2rem] border-4 border-blue-700 shadow-toy-lg p-6 sm:p-9">
              <div class="flex flex-wrap items-center justify-between gap-4 mb-5">
                <div>
                  <h2 class="font-title font-bold text-2xl sm:text-3xl text-blue-950">1. Scrub Slider &amp; Hygiene Dial</h2>
                  <p class="text-sm font-bold text-slate-600">Set the scrub slider to 20s and toggle all 3 hygiene switches ON!</p>
                </div>
                <button type="button" onclick="goHome()" class="btn-toy min-h-[48px] px-5 py-3 rounded-2xl bg-slate-100 border-2 border-slate-300 font-title font-bold text-sm">← Board</button>
              </div>
              ${renderPhysicalBanner(card)}

              <div class="grid grid-cols-1 md:grid-cols-2 gap-6 max-w-3xl mx-auto">
                <div class="bg-blue-50 border-2 border-blue-200 rounded-3xl p-6">
                  <div class="font-title font-bold text-lg text-slate-900 mb-2">⏱️ Scrub Time: ${secs}s</div>
                  <input type="range" min="5" max="25" step="5" value="${secs}" oninput="hygL3SetScrubSlider(this.value)" class="w-full h-3 accent-blue-600 cursor-pointer mb-3" />
                  <div class="text-xs font-bold text-slate-600">Target: at least 20 seconds of scrubbing.</div>
                </div>

                <div class="bg-slate-50 border-2 border-slate-200 rounded-3xl p-6 space-y-3">
                  <div class="font-title font-bold text-base text-slate-900">🎚️ Hygiene Switches (${swCount}/3)</div>
                  ${[
                    { key: 'hands', label: 'Wash before eating & after toilet' },
                    { key: 'desk', label: 'Wipe shared tables & devices' },
                    { key: 'towel', label: 'Dry with a clean towel' }
                  ].map(item => {
                    const on = !!sw[item.key];
                    return `
                      <button type="button" onclick="hygL3ToggleSwitch('${item.key}')" class="btn-toy min-h-[52px] w-full px-4 py-2.5 rounded-xl border-2 flex items-center justify-between ${on ? 'bg-blue-600 border-blue-800 text-white' : 'bg-white border-slate-300 text-slate-900'}">
                        <span class="font-title font-bold text-xs sm:text-sm">${item.label}</span>
                        <span class="font-title font-bold text-xs">${on ? 'ON' : 'OFF'}</span>
                      </button>
                    `;
                  }).join('')}
                </div>
              </div>
              ${renderCompletionFooter('h_wash', 'Scrub Slider & Hygiene Dial Complete!')}
            </div>
          `;
          return;
        }

        if (id === 'h_teeth') {
          const ph = Number(labState.acidSlider);
          if (ph >= 6.5) completeIsland('h_teeth');

          stage.innerHTML = `
            <div class="bg-white/95 rounded-[2rem] border-4 border-teal-700 shadow-toy-lg p-6 sm:p-9">
              <div class="flex flex-wrap items-center justify-between gap-4 mb-5">
                <div>
                  <h2 class="font-title font-bold text-2xl sm:text-3xl text-teal-950">2. pH Slider Balance Lab (pH ${ph.toFixed(1)})</h2>
                  <p class="text-sm font-bold text-slate-600">Slide the pH dial to 6.5 or higher!</p>
                </div>
                <button type="button" onclick="goHome()" class="btn-toy min-h-[48px] px-5 py-3 rounded-2xl bg-slate-100 border-2 border-slate-300 font-title font-bold text-sm">← Board</button>
              </div>
              ${renderPhysicalBanner(card)}

              <div class="bg-teal-50 border-2 border-teal-200 rounded-3xl p-6 sm:p-8 max-w-2xl mx-auto">
                <div class="flex justify-between font-title font-bold text-sm text-slate-800 mb-3">
                  <span>Acidic (4.5)</span>
                  <span>Current pH: ${ph.toFixed(1)}</span>
                  <span>Balanced (7.0)</span>
                </div>
                <input type="range" min="4.5" max="7.0" step="0.5" value="${ph}" oninput="hygL3SetAcidSlider(this.value)" class="w-full h-3 accent-teal-600 cursor-pointer mb-3" />
                <div class="text-xs font-bold text-slate-700">Rinsing with clean water and brushing gently supports healthy enamel.</div>
              </div>
              ${renderCompletionFooter('h_teeth', 'pH Slider Balanced!')}
            </div>
          `;
          return;
        }

        if (id === 'h_cough') {
          const steps = [
            '1. Turn away & cover cough/sneeze with bent elbow or tissue',
            '2. Dispose of used tissue in a closed bin',
            '3. Wash hands with soap and water right away',
            '4. Let a teacher or parent know if feeling unwell'
          ];
          const cur = labState.containmentStep;
          if (cur >= 4) completeIsland('h_cough');

          stage.innerHTML = `
            <div class="bg-white/95 rounded-[2rem] border-4 border-amber-600 shadow-toy-lg p-6 sm:p-9">
              <div class="flex flex-wrap items-center justify-between gap-4 mb-5">
                <div>
                  <h2 class="font-title font-bold text-2xl sm:text-3xl text-amber-950">3. Containment Step Sequencer (${cur}/4)</h2>
                  <p class="text-sm font-bold text-slate-600">Tap steps 1 through 4 in order!</p>
                </div>
                <button type="button" onclick="goHome()" class="btn-toy min-h-[48px] px-5 py-3 rounded-2xl bg-slate-100 border-2 border-slate-300 font-title font-bold text-sm">← Board</button>
              </div>
              ${renderPhysicalBanner(card)}

              <div class="grid grid-cols-1 sm:grid-cols-2 gap-4 max-w-3xl mx-auto">
                ${[steps[2], steps[0], steps[3], steps[1]].map(label => {
                  const num = Number(label.charAt(0));
                  const done = num <= cur;
                  return `
                    <button type="button" onclick="hygL3TapContainment(${num})" class="btn-toy min-h-[96px] p-5 rounded-3xl border-2 text-left flex items-center justify-between gap-3 ${done ? 'bg-slate-100 border-slate-400' : 'bg-white border-amber-300 hover:border-amber-500'}">
                      <span class="font-title font-bold text-sm sm:text-base text-slate-900">${label}</span>
                      <span class="font-title font-bold text-sm text-slate-700">${done ? '✓' : 'Tap'}</span>
                    </button>
                  `;
                }).join('')}
              </div>
              ${renderCompletionFooter('h_cough', 'Containment Sequence Complete!')}
            </div>
          `;
          return;
        }

        if (id === 'h_fuel') {
          const waterVal = Number(labState.energySlider);
          const swOn = !!labState.focusSwitch;
          if (waterVal >= 7 && swOn) completeIsland('h_fuel');

          stage.innerHTML = `
            <div class="bg-white/95 rounded-[2rem] border-4 border-emerald-700 shadow-toy-lg p-6 sm:p-9">
              <div class="flex flex-wrap items-center justify-between gap-4 mb-5">
                <div>
                  <h2 class="font-title font-bold text-2xl sm:text-3xl text-emerald-950">4. Hydration &amp; Meal Dial Lab</h2>
                  <p class="text-sm font-bold text-slate-600">Slide daily water intake to 7+ cups and toggle Balanced Meals ON!</p>
                </div>
                <button type="button" onclick="goHome()" class="btn-toy min-h-[48px] px-5 py-3 rounded-2xl bg-slate-100 border-2 border-slate-300 font-title font-bold text-sm">← Board</button>
              </div>
              ${renderPhysicalBanner(card)}

              <div class="grid grid-cols-1 md:grid-cols-2 gap-6 max-w-3xl mx-auto">
                <div class="bg-emerald-50 border-2 border-emerald-200 rounded-3xl p-6">
                  <div class="font-title font-bold text-lg text-slate-900 mb-2">💧 Daily Water Cups: ${waterVal}</div>
                  <input type="range" min="1" max="8" step="1" value="${waterVal}" oninput="hygL3SetEnergySlider(this.value)" class="w-full h-3 accent-emerald-600 cursor-pointer mb-3" />
                  <div class="text-xs font-bold text-slate-600">Aim for 7–8 cups of clean water across the day.</div>
                </div>

                <div class="bg-slate-50 border-2 border-slate-200 rounded-3xl p-6 flex flex-col justify-between">
                  <div>
                    <div class="font-title font-bold text-lg text-slate-900 mb-1">🥗 Balanced Meal Switch</div>
                    <p class="text-xs font-bold text-slate-600 mb-4">Pair grains, protein, and fruit/veggies instead of skipping meals.</p>
                  </div>
                  <button type="button" onclick="hygL3ToggleFocusSwitch()" class="btn-toy min-h-[54px] w-full rounded-2xl border-2 font-title font-bold text-sm ${swOn ? 'bg-emerald-600 border-emerald-800 text-white' : 'bg-white border-slate-300 text-slate-900'}">
                    ${swOn ? 'Balanced Meals: ON' : 'Toggle Balanced Meals ON'}
                  </button>
                </div>
              </div>
              ${renderCompletionFooter('h_fuel', 'Hydration & Meal Dial Complete!')}
            </div>
          `;
          return;
        }

        if (id === 'h_mosquito') {
          const items = [
            { label: '🪣 Open bucket left outside in rain', isTrap: true },
            { label: '🍶 Sealed water bottle in school bag', isTrap: false },
            { label: '🥥 Coconut shell holding rainwater', isTrap: true },
            { label: '🪴 Saucer under pot filled with stagnant water', isTrap: true }
          ];
          const flags = labState.trapFlags || {};
          if (items.every((it, idx) => !!flags[idx] === it.isTrap)) completeIsland('h_mosquito');

          stage.innerHTML = `
            <div class="bg-white/95 rounded-[2rem] border-4 border-rose-700 shadow-toy-lg p-6 sm:p-9">
              <div class="flex flex-wrap items-center justify-between gap-4 mb-5">
                <div>
                  <h2 class="font-title font-bold text-2xl sm:text-3xl text-rose-950">5. Spot-the-Trap Yard Scan</h2>
                  <p class="text-sm font-bold text-slate-600">Flag the 3 standing-water traps and leave the safe item unflagged!</p>
                </div>
                <button type="button" onclick="goHome()" class="btn-toy min-h-[48px] px-5 py-3 rounded-2xl bg-slate-100 border-2 border-slate-300 font-title font-bold text-sm">← Board</button>
              </div>
              ${renderPhysicalBanner(card)}

              <div class="space-y-3.5 max-w-3xl mx-auto">
                ${items.map((it, idx) => {
                  const flagged = !!flags[idx];
                  return `
                    <button type="button" onclick="hygL3ToggleTrap(${idx})" class="btn-toy min-h-[72px] w-full p-4 rounded-2xl border-2 text-left flex items-center justify-between gap-4 ${flagged ? 'bg-rose-50 border-rose-500' : 'bg-white border-slate-300 hover:border-rose-400'}">
                      <span class="font-bold text-sm text-slate-900">${it.label}</span>
                      <span class="px-3 py-1.5 rounded-full text-xs font-title font-bold shrink-0 ${flagged ? 'bg-rose-600 text-white' : 'bg-slate-100 text-slate-700'}">${flagged ? 'FLAGGED' : 'Scan'}</span>
                    </button>
                  `;
                }).join('')}
              </div>
              ${renderCompletionFooter('h_mosquito', 'Spot-the-Trap Yard Scan Complete!')}
            </div>
          `;
          return;
        }
      }

      /* ======================================================================
         10. PERSONAL BOUNDARIES (LEVEL 1, LEVEL 2 WITH LINE-MATCH, LEVEL 3)
         ====================================================================== */
      function renderBoundariesLevel1(stage, id) {
        const card = getCurrentCards().find(c => c.id === id);

        if (id === 'b_bubble') {
          const dist = labState.bubbleDist;
          const comfortable = dist === 3;
          if (comfortable) completeIsland('b_bubble');
          const labels = ['1 Step (Too Close)', '2 Steps (Getting There)', '3 Steps (Arm’s-Length Space)', '4 Steps (Far Apart)'];

          stage.innerHTML = `
            <div class="bg-white/95 rounded-[2rem] border-4 border-indigo-400 shadow-toy-lg p-6 sm:p-9">
              <div class="flex flex-wrap items-center justify-between gap-4 mb-5">
                <div>
                  <h2 class="font-title font-bold text-2xl sm:text-3xl text-indigo-950">1. Personal Space Bubble Slider</h2>
                  <p class="text-sm font-bold text-slate-600">Move the slider to 3 steps for comfortable arm’s-length space!</p>
                </div>
                <button type="button" onclick="goHome()" class="btn-toy min-h-[48px] px-5 py-3 rounded-2xl bg-slate-100 border-2 border-slate-300 font-title font-bold text-sm">← Board</button>
              </div>
              ${renderPhysicalBanner(card)}

              <div class="bg-indigo-50 border-2 border-indigo-200 rounded-3xl p-6 sm:p-8 max-w-2xl mx-auto text-center">
                <div class="flex items-center justify-center gap-6 sm:gap-12 my-6 min-h-[120px]">
                  <div class="w-24 h-24 rounded-full flex items-center justify-center text-5xl border-4 ${comfortable ? 'bg-white border-indigo-500 pulse-target' : 'bg-rose-100 border-rose-300'}">🐯</div>
                  <div style="width:${dist * 34}px" class="h-2 rounded-full bg-indigo-500 transition-all duration-200"></div>
                  <div class="w-20 h-20 rounded-full bg-white border-2 border-indigo-300 flex items-center justify-center text-4xl">🧒</div>
                </div>

                <div class="font-title font-bold text-lg text-slate-900 mb-4">${labels[dist - 1]}</div>
                <input type="range" min="1" max="4" value="${dist}" oninput="bndL1SetDist(this.value)" class="w-full max-w-md accent-indigo-600 cursor-pointer" />
              </div>
              ${renderCompletionFooter('b_bubble', 'Personal Space Bubble Found!')}
            </div>
          `;
          return;
        }

        if (id === 'b_consent') {
          const step = labState.consentStep;
          if (step >= 2) completeIsland('b_consent');

          stage.innerHTML = `
            <div class="bg-white/95 rounded-[2rem] border-4 border-sky-400 shadow-toy-lg p-6 sm:p-9">
              <div class="flex flex-wrap items-center justify-between gap-4 mb-5">
                <div>
                  <h2 class="font-title font-bold text-2xl sm:text-3xl text-sky-950">2. Ask Permission First</h2>
                  <p class="text-sm font-bold text-slate-600">Practice asking before hugging or borrowing, and respecting "No"!</p>
                </div>
                <button type="button" onclick="goHome()" class="btn-toy min-h-[48px] px-5 py-3 rounded-2xl bg-slate-100 border-2 border-slate-300 font-title font-bold text-sm">← Board</button>
              </div>
              ${renderPhysicalBanner(card)}

              <div class="bg-sky-50 border-2 border-sky-200 rounded-3xl p-6 sm:p-8 max-w-2xl mx-auto text-center">
                ${step === 0 ? `
                  <div class="text-5xl mb-3">🤗</div>
                  <h3 class="font-title font-bold text-xl text-slate-900">Your friend is smiling after recess. What do you do first?</h3>
                  <div class="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-6">
                    <button type="button" onclick="bndL1Consent(1)" class="btn-toy min-h-[76px] p-5 rounded-2xl bg-white border-2 border-sky-400 font-title font-bold text-base text-slate-900">💬 Ask: "May I give you a hug?"</button>
                    <button type="button" onclick="playSound('boing'); triggerKiriReaction('bad')" class="btn-toy min-h-[76px] p-5 rounded-2xl bg-white border-2 border-slate-300 font-title font-bold text-base text-slate-900">🏃 Hug without asking</button>
                  </div>
                ` : step === 1 ? `
                  <div class="text-5xl mb-3">✋</div>
                  <h3 class="font-title font-bold text-xl text-slate-900">Your friend says: "No thank you, let’s do a high-five instead!"</h3>
                  <div class="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-6">
                    <button type="button" onclick="bndL1Consent(2)" class="btn-toy min-h-[76px] p-5 rounded-2xl bg-white border-2 border-sky-400 font-title font-bold text-base text-slate-900">🙌 Say "Okay!" &amp; give a high-five</button>
                    <button type="button" onclick="playSound('boing'); triggerKiriReaction('bad')" class="btn-toy min-h-[76px] p-5 rounded-2xl bg-white border-2 border-slate-300 font-title font-bold text-base text-slate-900">😠 Insist on a hug anyway</button>
                  </div>
                ` : `
                  <div class="text-6xl mb-3">🙌</div>
                  <h3 class="font-title font-bold text-2xl text-slate-900">Respectful Friendship Practiced!</h3>
                `}
              </div>
              ${renderCompletionFooter('b_consent', 'Ask Permission First Complete!')}
            </div>
          `;
          return;
        }

        if (id === 'b_redflags') {
          const cards = [
            { id: 'bday', icon: '🎂', text: 'A surprise birthday card for Mom tomorrow', bucket: 'surprise' },
            { id: 'touch', icon: '🚨', text: '"Don’t tell your teacher I touched you"', bucket: 'secret' },
            { id: 'gift', icon: '🎁', text: '"Keep this candy secret from your parents"', bucket: 'secret' },
            { id: 'draw', icon: '🎨', text: 'Hiding a thank-you drawing until Friday', bucket: 'surprise' }
          ];
          const doneCount = Object.keys(labState.secretSorted).length;
          if (doneCount >= 4) completeIsland('b_redflags');

          stage.innerHTML = `
            <div class="bg-white/95 rounded-[2rem] border-4 border-rose-400 shadow-toy-lg p-6 sm:p-9">
              <div class="flex flex-wrap items-center justify-between gap-4 mb-5">
                <div>
                  <h2 class="font-title font-bold text-2xl sm:text-3xl text-rose-900">3. Happy Surprise vs. Unsafe Secret (${doneCount}/4)</h2>
                  <p class="text-sm font-bold text-slate-600">Select a card, then sort it into Happy Surprise or Unsafe Secret!</p>
                </div>
                <button type="button" onclick="goHome()" class="btn-toy min-h-[48px] px-5 py-3 rounded-2xl bg-slate-100 border-2 border-slate-300 font-title font-bold text-sm">← Board</button>
              </div>
              ${renderPhysicalBanner(card)}

              <div class="grid grid-cols-1 sm:grid-cols-2 gap-3.5 mb-6">
                ${cards.map(c => {
                  const sorted = !!labState.secretSorted[c.id];
                  const sel = labState.selectedSecret === c.id;
                  return `
                    <button type="button" onclick="bndL1SelectSecret('${c.id}')" class="btn-toy min-h-[72px] p-4 rounded-2xl border-2 text-left flex items-center gap-3 ${sorted ? 'opacity-30 bg-slate-100 border-slate-200 pointer-events-none' : sel ? 'bg-amber-100 border-amber-500 ring-4 ring-amber-200' : 'bg-white border-slate-300'}">
                      <span class="text-3xl">${c.icon}</span>
                      <span class="font-title font-bold text-sm text-slate-900">${c.text}</span>
                    </button>
                  `;
                }).join('')}
              </div>

              <div class="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <button type="button" onclick="bndL1PlaceSecret('surprise')" class="btn-toy min-h-[96px] p-6 rounded-3xl border-2 border-dashed border-slate-400 bg-slate-50 text-center">
                  <div class="text-4xl mb-1">🎂</div>
                  <div class="font-title font-bold text-lg text-slate-900">Happy Surprise</div>
                  <div class="text-xs font-bold text-slate-600">Fun surprise shared soon with family</div>
                </button>
                <button type="button" onclick="bndL1PlaceSecret('secret')" class="btn-toy min-h-[96px] p-6 rounded-3xl border-2 border-dashed border-rose-400 bg-rose-50 text-center">
                  <div class="text-4xl mb-1">✋</div>
                  <div class="font-title font-bold text-lg text-rose-950">Unsafe Secret — Say "NO!" &amp; Tell</div>
                  <div class="text-xs font-bold text-rose-800">Never keep secrets that feel scary or wrong</div>
                </button>
              </div>
              ${renderCompletionFooter('b_redflags', 'All 4 Cards Sorted!')}
            </div>
          `;
          return;
        }

        if (id === 'b_helpers') {
          const helpers = [
            { icon: '👩‍🏫', name: 'Handa Academy Teacher', role: 'Helps at school right away' },
            { icon: '👨‍👩‍👧', name: 'Parents & Guardians', role: 'Protects and listens at home' },
            { icon: '🩺', name: 'School Nurse / Staff', role: 'Cares for health & safety' },
            { icon: '👵', name: 'Trusted Family Elder', role: 'Supports and guides you' }
          ];
          const count = labState.trustedAdults.size;
          if (count >= 4) completeIsland('b_helpers');

          stage.innerHTML = `
            <div class="bg-white/95 rounded-[2rem] border-4 border-purple-400 shadow-toy-lg p-6 sm:p-9">
              <div class="flex flex-wrap items-center justify-between gap-4 mb-5">
                <div>
                  <h2 class="font-title font-bold text-2xl sm:text-3xl text-purple-950">4. Trusted Adults Circle (${count}/4)</h2>
                  <p class="text-sm font-bold text-slate-600">Tap all 4 trusted adults to add them to your safety circle!</p>
                </div>
                <button type="button" onclick="goHome()" class="btn-toy min-h-[48px] px-5 py-3 rounded-2xl bg-slate-100 border-2 border-slate-300 font-title font-bold text-sm">← Board</button>
              </div>
              ${renderPhysicalBanner(card)}

              <div class="grid grid-cols-1 sm:grid-cols-2 gap-5">
                ${helpers.map((h, idx) => {
                  const added = labState.trustedAdults.has(idx);
                  return `
                    <button type="button" onclick="bndL1AddHelper(${idx})" class="btn-toy min-h-[96px] p-6 rounded-3xl border-2 text-left flex items-center justify-between ${added ? 'bg-slate-100 border-slate-400' : 'bg-white border-slate-300 hover:border-purple-400'}">
                      <div class="flex items-center gap-4">
                        <span class="text-5xl">${h.icon}</span>
                        <div>
                          <div class="font-title font-bold text-lg text-slate-900">${h.name}</div>
                          <div class="text-xs font-bold text-slate-600">${h.role}</div>
                        </div>
                      </div>
                      <span class="text-lg font-title font-bold text-slate-700">${added ? '✓' : '+'}</span>
                    </button>
                  `;
                }).join('')}
              </div>
              ${renderCompletionFooter('b_helpers', 'Trusted Adults Circle Complete!')}
            </div>
          `;
          return;
        }
      }

      function renderBoundariesLevel2(stage, id) {
        const card = getCurrentCards().find(c => c.id === id);

        if (id === 'b_bubble') {
          if (!lineMatchConfig || lineMatchConfig.id !== 'bnd_l2_domains') {
            setupLineMatch({
              id: 'bnd_l2_domains',
              accentBorder: 'border-indigo-300',
              accentBg: 'bg-indigo-50/70',
              leftItems: [
                { id: 'd1', icon: '🤝', label: 'Asking before hugging a friend', matchId: 'dom_phys' },
                { id: 'd2', icon: '💬', label: 'Refusing to join group teasing', matchId: 'dom_emot' },
                { id: 'd3', icon: '🎒', label: 'Asking before opening a classmate’s bag', matchId: 'dom_prop' },
                { id: 'd4', icon: '📸', label: 'Asking before sharing a friend’s photo online', matchId: 'dom_digi' }
              ],
              rightItems: [
                { id: 'dom_prop', icon: '🔑', label: 'Property Boundary' },
                { id: 'dom_digi', icon: '🌐', label: 'Digital Boundary' },
                { id: 'dom_phys', icon: '🫧', label: 'Physical Boundary' },
                { id: 'dom_emot', icon: '💛', label: 'Emotional Boundary' }
              ]
            }, () => completeIsland('b_bubble'));
          }

          stage.innerHTML = `
            <div class="bg-white/95 rounded-[2rem] border-4 border-indigo-600 shadow-toy-lg p-6 sm:p-9">
              <div class="flex flex-wrap items-center justify-between gap-4 mb-5">
                <div>
                  <h2 class="font-title font-bold text-2xl sm:text-3xl text-indigo-950">1. Line-Match Boundary Domains</h2>
                  <p class="text-sm font-bold text-slate-600">Tap a scenario box on the left, then tap its matching boundary domain on the right!</p>
                </div>
                <button type="button" onclick="goHome()" class="btn-toy min-h-[48px] px-5 py-3 rounded-2xl bg-slate-100 border-2 border-slate-300 font-title font-bold text-sm">← Board</button>
              </div>
              ${renderPhysicalBanner(card)}
              ${renderLineMatchHtml()}
              ${renderCompletionFooter('b_bubble', 'Boundary Domains Line-Match Complete!')}
            </div>
          `;
          requestAnimationFrame(drawLineMatchSvg);
          return;
        }

        if (id === 'b_consent') {
          const blocks = [
            { step: 1, text: '"I feel uncomfortable when photos are shared without asking,"' },
            { step: 2, text: '"because my privacy matters to me."' },
            { step: 3, text: '"Please ask me first before posting."' }
          ];
          const done = labState.iStatementParts.length >= 3;
          if (done) completeIsland('b_consent');

          stage.innerHTML = `
            <div class="bg-white/95 rounded-[2rem] border-4 border-cyan-600 shadow-toy-lg p-6 sm:p-9">
              <div class="flex flex-wrap items-center justify-between gap-4 mb-5">
                <div>
                  <h2 class="font-title font-bold text-2xl sm:text-3xl text-cyan-950">2. Assertive "I-Statement" Builder (${labState.iStatementParts.length}/3)</h2>
                  <p class="text-sm font-bold text-slate-600">Tap parts 1, 2, and 3 in order to build a clear boundary statement!</p>
                </div>
                <button type="button" onclick="goHome()" class="btn-toy min-h-[48px] px-5 py-3 rounded-2xl bg-slate-100 border-2 border-slate-300 font-title font-bold text-sm">← Board</button>
              </div>
              ${renderPhysicalBanner(card)}

              <div class="bg-cyan-50 border-2 border-cyan-200 rounded-3xl p-6 max-w-2xl mx-auto">
                <div class="bg-white rounded-2xl p-5 border-2 border-cyan-300 min-h-[84px] mb-5 font-title font-bold text-base sm:text-lg text-slate-900">
                  ${labState.iStatementParts.length === 0 ? '<span class="text-slate-400">Your statement appears here...</span>' : labState.iStatementParts.join(' ')}
                </div>

                <div class="space-y-3">
                  ${[blocks[1], blocks[2], blocks[0]].map(b => {
                    const used = labState.iStatementParts.includes(b.text);
                    return `
                      <button type="button" onclick="bndL2AddPart(${b.step}, ${escapeAttr(JSON.stringify(b.text))})" class="btn-toy min-h-[56px] w-full p-4 rounded-2xl border-2 text-left font-title font-bold text-sm ${used ? 'bg-slate-100 border-slate-400 text-slate-900' : 'bg-white border-slate-300 hover:border-cyan-500'}">
                        ${used ? '✓ ' : `Part ${b.step}: `}${b.text}
                      </button>
                    `;
                  }).join('')}
                </div>
              </div>
              ${renderCompletionFooter('b_consent', 'Assertive Statement Complete!')}
            </div>
          `;
          return;
        }

        if (id === 'b_redflags') {
          const flags = [
            { id: 'f1', msg: '💬 Unknown user: "Don’t tell your parents we chat—send me your school photo."', action: 'Block User & Tell Trusted Adult' },
            { id: 'f2', msg: '🎁 Stranger in game: "I’ll give game coins if you share your live location."', action: 'Refuse & Never Share Location' },
            { id: 'f3', msg: '🤫 Older acquaintance: "Keep our secret meeting hidden from everyone."', action: 'Say "NO!", Step Away & Tell Adult' }
          ];
          const count = labState.redFlagChecked.size;
          if (count >= 3) completeIsland('b_redflags');

          stage.innerHTML = `
            <div class="bg-white/95 rounded-[2rem] border-4 border-rose-600 shadow-toy-lg p-6 sm:p-9">
              <div class="flex flex-wrap items-center justify-between gap-4 mb-5">
                <div>
                  <h2 class="font-title font-bold text-2xl sm:text-3xl text-rose-950">3. Online Red Flag Decoder (${count}/3)</h2>
                  <p class="text-sm font-bold text-slate-600">Tap the safe protective response for each message!</p>
                </div>
                <button type="button" onclick="goHome()" class="btn-toy min-h-[48px] px-5 py-3 rounded-2xl bg-slate-100 border-2 border-slate-300 font-title font-bold text-sm">← Board</button>
              </div>
              ${renderPhysicalBanner(card)}

              <div class="space-y-4">
                ${flags.map(fl => {
                  const solved = labState.redFlagChecked.has(fl.id);
                  return `
                    <div class="p-5 rounded-3xl border-2 ${solved ? 'bg-slate-100 border-slate-400' : 'bg-rose-50/70 border-rose-300'} flex flex-wrap items-center justify-between gap-4">
                      <div class="font-bold text-sm sm:text-base text-slate-900">${fl.msg}</div>
                      <button type="button" onclick="bndL2Flag('${fl.id}')" class="btn-toy min-h-[48px] px-5 py-2.5 rounded-2xl font-title font-bold text-xs sm:text-sm ${solved ? 'bg-slate-700 text-white' : 'bg-rose-600 text-white'}">
                        ${solved ? `✓ ${fl.action}` : `🛡️ ${fl.action}`}
                      </button>
                    </div>
                  `;
                }).join('')}
              </div>
              ${renderCompletionFooter('b_redflags', 'Red Flag Decoder Complete!')}
            </div>
          `;
          return;
        }

        if (id === 'b_helpers') {
          const steps = [
            '1. Listen calmly to your friend without judging or blaming them.',
            '2. Remind them: "It is not your fault, and we do not keep unsafe secrets."',
            '3. Walk together to talk to a Handa Academy teacher or parent.',
            '4. Keep telling trusted adults until protective help is given.'
          ];
          const cur = labState.bystanderStep;
          if (cur >= 4) completeIsland('b_helpers');

          stage.innerHTML = `
            <div class="bg-white/95 rounded-[2rem] border-4 border-purple-600 shadow-toy-lg p-6 sm:p-9">
              <div class="flex flex-wrap items-center justify-between gap-4 mb-5">
                <div>
                  <h2 class="font-title font-bold text-2xl sm:text-3xl text-purple-950">4. Helping a Friend Steps (${cur}/4)</h2>
                  <p class="text-sm font-bold text-slate-600">Tap steps 1 through 4 in order!</p>
                </div>
                <button type="button" onclick="goHome()" class="btn-toy min-h-[48px] px-5 py-3 rounded-2xl bg-slate-100 border-2 border-slate-300 font-title font-bold text-sm">← Board</button>
              </div>
              ${renderPhysicalBanner(card)}

              <div class="space-y-3.5 max-w-2xl mx-auto">
                ${steps.map((st, idx) => {
                  const done = idx < cur;
                  return `
                    <button type="button" onclick="bndL2Bystander(${idx})" class="btn-toy min-h-[68px] w-full p-5 rounded-2xl border-2 text-left flex items-center justify-between ${done ? 'bg-slate-100 border-slate-400' : 'bg-white border-slate-300 hover:border-purple-500'}">
                      <span class="font-title font-bold text-base text-slate-900">${st}</span>
                      <span class="text-base font-title font-bold text-slate-700">${done ? '✓' : '→'}</span>
                    </button>
                  `;
                }).join('')}
              </div>
              ${renderCompletionFooter('b_helpers', 'Helping a Friend Steps Complete!')}
            </div>
          `;
          return;
        }
      }

      function renderBoundariesLevel3(stage, id) {
        const card = getCurrentCards().find(c => c.id === id);

        if (id === 'b_bubble') {
          const dist = Number(labState.comfortSlider);
          const sw = labState.respectSwitches || {};
          const swCount = Object.values(sw).filter(Boolean).length;
          if (dist === 3 && swCount >= 2) completeIsland('b_bubble');

          stage.innerHTML = `
            <div class="bg-white/95 rounded-[2rem] border-4 border-indigo-700 shadow-toy-lg p-6 sm:p-9">
              <div class="flex flex-wrap items-center justify-between gap-4 mb-5">
                <div>
                  <h2 class="font-title font-bold text-2xl sm:text-3xl text-indigo-950">1. Comfort &amp; Respect Dial</h2>
                  <p class="text-sm font-bold text-slate-600">Set the space slider to 3 and flip both respect switches ON!</p>
                </div>
                <button type="button" onclick="goHome()" class="btn-toy min-h-[48px] px-5 py-3 rounded-2xl bg-slate-100 border-2 border-slate-300 font-title font-bold text-sm">← Board</button>
              </div>
              ${renderPhysicalBanner(card)}

              <div class="grid grid-cols-1 md:grid-cols-2 gap-6 max-w-3xl mx-auto">
                <div class="bg-indigo-50 border-2 border-indigo-200 rounded-3xl p-6">
                  <div class="font-title font-bold text-lg text-slate-900 mb-2">📏 Space Setting: ${dist} Steps</div>
                  <input type="range" min="1" max="4" step="1" value="${dist}" oninput="bndL3SetComfortSlider(this.value)" class="w-full h-3 accent-indigo-600 cursor-pointer mb-3" />
                  <div class="text-xs font-bold text-slate-600">Slide to 3 for comfortable arm’s-length space.</div>
                </div>

                <div class="bg-slate-50 border-2 border-slate-200 rounded-3xl p-6 space-y-3">
                  <div class="font-title font-bold text-base text-slate-900">🎚️ Respect Switches (${swCount}/2)</div>
                  ${[
                    { key: 'ask', label: 'Ask before touching or borrowing' },
                    { key: 'listen', label: 'Stop right away if someone says no' }
                  ].map(item => {
                    const on = !!sw[item.key];
                    return `
                      <button type="button" onclick="bndL3ToggleRespect('${item.key}')" class="btn-toy min-h-[54px] w-full px-4 py-2.5 rounded-xl border-2 flex items-center justify-between ${on ? 'bg-indigo-600 border-indigo-800 text-white' : 'bg-white border-slate-300 text-slate-900'}">
                        <span class="font-title font-bold text-xs sm:text-sm">${item.label}</span>
                        <span class="font-title font-bold text-xs">${on ? 'ON' : 'OFF'}</span>
                      </button>
                    `;
                  }).join('')}
                </div>
              </div>
              ${renderCompletionFooter('b_bubble', 'Comfort & Respect Dial Complete!')}
            </div>
          `;
          return;
        }

        if (id === 'b_consent') {
          if (!lineMatchConfig || lineMatchConfig.id !== 'bnd_l3_consent') {
            setupLineMatch({
              id: 'bnd_l3_consent',
              accentBorder: 'border-cyan-300',
              accentBg: 'bg-cyan-50/70',
              leftItems: [
                { id: 'c1', icon: '🙋', label: 'Friend says "Not right now"', matchId: 'r_stop' },
                { id: 'c2', icon: '📷', label: 'Group photo taken at school', matchId: 'r_askphoto' },
                { id: 'c3', icon: '🎮', label: 'Friend wants a break from game', matchId: 'r_switch' }
              ],
              rightItems: [
                { id: 'r_askphoto', icon: '💬', label: 'Ask before sharing or posting' },
                { id: 'r_switch', icon: '🔄', label: 'Respect their break or change activity' },
                { id: 'r_stop', icon: '✋', label: 'Respect the "No" without pressure' }
              ]
            }, () => completeIsland('b_consent'));
          }

          stage.innerHTML = `
            <div class="bg-white/95 rounded-[2rem] border-4 border-cyan-700 shadow-toy-lg p-6 sm:p-9">
              <div class="flex flex-wrap items-center justify-between gap-4 mb-5">
                <div>
                  <h2 class="font-title font-bold text-2xl sm:text-3xl text-cyan-950">2. Consent &amp; Choice Line-Match</h2>
                  <p class="text-sm font-bold text-slate-600">Draw a line from each situation on the left to its respectful choice on the right!</p>
                </div>
                <button type="button" onclick="goHome()" class="btn-toy min-h-[48px] px-5 py-3 rounded-2xl bg-slate-100 border-2 border-slate-300 font-title font-bold text-sm">← Board</button>
              </div>
              ${renderPhysicalBanner(card)}
              ${renderLineMatchHtml()}
              ${renderCompletionFooter('b_consent', 'Consent Line-Match Complete!')}
            </div>
          `;
          requestAnimationFrame(drawLineMatchSvg);
          return;
        }

        if (id === 'b_redflags') {
          const msgs = [
            { text: '💬 "Keep our secret chat hidden from your teachers and parents."', isTrap: true },
            { text: '🏫 "Class trip reminder: Permission slips are due Friday."', isTrap: false },
            { text: '📸 "Send a private picture now and nobody will know."', isTrap: true },
            { text: '📍 "Share where you walk home alone right after school."', isTrap: true }
          ];
          const flags = labState.chatTrapFlags || {};
          if (msgs.every((m, idx) => !!flags[idx] === m.isTrap)) completeIsland('b_redflags');

          stage.innerHTML = `
            <div class="bg-white/95 rounded-[2rem] border-4 border-rose-700 shadow-toy-lg p-6 sm:p-9">
              <div class="flex flex-wrap items-center justify-between gap-4 mb-5">
                <div>
                  <h2 class="font-title font-bold text-2xl sm:text-3xl text-rose-950">3. Spot-the-Trap Chat Scan</h2>
                  <p class="text-sm font-bold text-slate-600">Flag the 3 trap messages and leave the safe school note unflagged!</p>
                </div>
                <button type="button" onclick="goHome()" class="btn-toy min-h-[48px] px-5 py-3 rounded-2xl bg-slate-100 border-2 border-slate-300 font-title font-bold text-sm">← Board</button>
              </div>
              ${renderPhysicalBanner(card)}

              <div class="space-y-3.5 max-w-3xl mx-auto">
                ${msgs.map((m, idx) => {
                  const flagged = !!flags[idx];
                  return `
                    <button type="button" onclick="bndL3ToggleTrap(${idx})" class="btn-toy min-h-[72px] w-full p-4 rounded-2xl border-2 text-left flex items-center justify-between gap-4 ${flagged ? 'bg-rose-50 border-rose-500' : 'bg-white border-slate-300 hover:border-rose-400'}">
                      <span class="font-bold text-sm text-slate-900">${m.text}</span>
                      <span class="px-3 py-1.5 rounded-full text-xs font-title font-bold shrink-0 ${flagged ? 'bg-rose-600 text-white' : 'bg-slate-100 text-slate-700'}">${flagged ? 'TRAP FLAGGED' : 'Scan'}</span>
                    </button>
                  `;
                }).join('')}
              </div>
              ${renderCompletionFooter('b_redflags', 'Spot-the-Trap Chat Scan Complete!')}
            </div>
          `;
          return;
        }

        if (id === 'b_helpers') {
          const sw = labState.networkSwitches || {};
          const count = Object.values(sw).filter(Boolean).length;
          if (count >= 4) completeIsland('b_helpers');

          stage.innerHTML = `
            <div class="bg-white/95 rounded-[2rem] border-4 border-purple-700 shadow-toy-lg p-6 sm:p-9">
              <div class="flex flex-wrap items-center justify-between gap-4 mb-5">
                <div>
                  <h2 class="font-title font-bold text-2xl sm:text-3xl text-purple-950">4. Support Network Switches (${count}/4)</h2>
                  <p class="text-sm font-bold text-slate-600">Toggle all 4 support switches ON so your safety net is ready!</p>
                </div>
                <button type="button" onclick="goHome()" class="btn-toy min-h-[48px] px-5 py-3 rounded-2xl bg-slate-100 border-2 border-slate-300 font-title font-bold text-sm">← Board</button>
              </div>
              ${renderPhysicalBanner(card)}

              <div class="grid grid-cols-1 sm:grid-cols-2 gap-4 max-w-3xl mx-auto">
                ${[
                  { key: 'teacher', label: '👩‍🏫 Class & Subject Teachers' },
                  { key: 'family', label: '👨‍👩‍👧 Parents & Guardians' },
                  { key: 'counselor', label: '🩺 School Nurse / Counselor' },
                  { key: 'helpline', label: '📞 Trusted Community Adult' }
                ].map(item => {
                  const on = !!sw[item.key];
                  return `
                    <button type="button" onclick="bndL3ToggleNetwork('${item.key}')" class="btn-toy min-h-[68px] p-5 rounded-2xl border-2 flex items-center justify-between ${on ? 'bg-purple-600 border-purple-800 text-white' : 'bg-white border-slate-300 text-slate-900'}">
                      <span class="font-title font-bold text-sm sm:text-base">${item.label}</span>
                      <span class="font-title font-bold text-xs px-3 py-1 rounded-full ${on ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-700'}">${on ? 'ON' : 'OFF'}</span>
                    </button>
                  `;
                }).join('')}
              </div>
              ${renderCompletionFooter('b_helpers', 'Support Network Switches Complete!')}
            </div>
          `;
          return;
        }
      }

      /* Hygiene & Boundaries Handlers */
      function hygL1Scrub(idx) { if (!labState.scrubbedGerms.has(idx)) { labState.scrubbedGerms.add(idx); playSound('pop'); triggerKiriReaction('good'); renderActiveStage(); } }
      function hygL1TapTooth(idx) { if (!labState.brushedTeeth.has(idx)) { labState.brushedTeeth.add(idx); playSound('pop'); triggerKiriReaction('good'); renderActiveStage(); } }
      function hygL1BrushStart(e) { labState.isBrushing = true; hygL1BrushMove(e); }
      function hygL1BrushMove(e) {
        if (!labState.isBrushing) return;
        const el = document.elementFromPoint(e.clientX, e.clientY)?.closest('[data-tooth-idx]');
        if (el) {
          const i = Number(el.dataset.toothIdx);
          if (!labState.brushedTeeth.has(i)) { labState.brushedTeeth.add(i); playSound('pop'); renderActiveStage(); }
        }
      }
      function hygL1BrushEnd() { labState.isBrushing = false; }
      function hygL1CatchSneeze(choice) {
        const expected = ['elbow', 'tissue', 'wash'][labState.sneezeCaught];
        if (choice === expected) { labState.sneezeCaught++; playSound('pop'); triggerKiriReaction('good'); renderActiveStage(); }
        else { playSound('boing'); triggerKiriReaction('bad'); showToast('Try another option for this moment!'); }
      }
      function hygL1PickFood(id, good) {
        if (!good) { playSound('boing'); triggerKiriReaction('bad'); showToast('Choose clean water & healthy foods!'); return; }
        labState.lunchItems.add(id); playSound('pop'); triggerKiriReaction('good'); renderActiveStage();
      }
      function hygL1DragFood(ev, id, good) { if (ev.dataTransfer) ev.dataTransfer.setData('text/plain', JSON.stringify({ id, good })); }
      function hygL1DropFood(ev) {
        ev.preventDefault();
        try {
          const raw = ev.dataTransfer?.getData('text/plain');
          if (!raw) return;
          const d = JSON.parse(raw);
          hygL1PickFood(d.id, d.good);
        } catch (e) {}
      }
      function hygL1FixYard(idx) { labState.yardFixed.add(idx); playSound('pop'); triggerKiriReaction('good'); renderActiveStage(); }

      function hygL2RunMicro(mode) {
        playSound('pop');
        if (mode === 'soap') labState.microExperiment = 'done';
        else if (labState.microExperiment !== 'done') labState.microExperiment = 'water';
        triggerKiriReaction(mode === 'soap' ? 'good' : 'bad');
        renderActiveStage();
      }
      function hygL2Enamel(id, delta) {
        if (!labState.enamelActions.has(id)) {
          labState.enamelActions.add(id);
          labState.phLevel = Math.min(7.2, labState.phLevel + delta);
          playSound('pop'); triggerKiriReaction('good'); renderActiveStage();
        }
      }
      function hygL2Airflow(id) { labState.airflowFixes.add(id); playSound('pop'); triggerKiriReaction('good'); renderActiveStage(); }
      function hygL2BreakStage(step) {
        if (step === labState.aedesStages.size + 1) { labState.aedesStages.add(step); playSound('pop'); triggerKiriReaction('good'); renderActiveStage(); }
        else { playSound('boing'); triggerKiriReaction('bad'); showToast(`Tap Step ${labState.aedesStages.size + 1} next!`); }
      }

      function hygL3SetScrubSlider(val) { labState.scrubSlider = Number(val); if (labState.scrubSlider >= 20) playSound('pop'); renderActiveStage(); }
      function hygL3ToggleSwitch(key) { if (!labState.touchSwitches) labState.touchSwitches = {}; labState.touchSwitches[key] = !labState.touchSwitches[key]; playSound('pop'); renderActiveStage(); }
      function hygL3SetAcidSlider(val) { labState.acidSlider = Number(val); if (labState.acidSlider >= 6.5) playSound('pop'); renderActiveStage(); }
      function hygL3TapContainment(stepNum) {
        if (stepNum === labState.containmentStep + 1) { labState.containmentStep++; playSound('pop'); triggerKiriReaction('good'); }
        else { playSound('boing'); triggerKiriReaction('bad'); showToast(`Tap Step ${labState.containmentStep + 1} next!`); }
        renderActiveStage();
      }
      function hygL3SetEnergySlider(val) { labState.energySlider = Number(val); if (labState.energySlider >= 7) playSound('pop'); renderActiveStage(); }
      function hygL3ToggleFocusSwitch() { labState.focusSwitch = !labState.focusSwitch; playSound('pop'); renderActiveStage(); }
      function hygL3ToggleTrap(idx) { if (!labState.trapFlags) labState.trapFlags = {}; labState.trapFlags[idx] = !labState.trapFlags[idx]; playSound('pop'); renderActiveStage(); }

      function bndL1SetDist(val) { labState.bubbleDist = Number(val); if (labState.bubbleDist === 3) { playSound('pop'); triggerKiriReaction('good'); } renderActiveStage(); }
      function bndL1Consent(nextStep) { labState.consentStep = nextStep; playSound('pop'); triggerKiriReaction('good'); renderActiveStage(); }
      function bndL1SelectSecret(id) { playSound('click'); labState.selectedSecret = id; renderActiveStage(); }
      function bndL1PlaceSecret(bucket) {
        if (!labState.selectedSecret) { playSound('boing'); showToast('Tap a card above first!'); return; }
        const map = { bday: 'surprise', draw: 'surprise', touch: 'secret', gift: 'secret' };
        if (map[labState.selectedSecret] === bucket) { labState.secretSorted[labState.selectedSecret] = true; labState.selectedSecret = null; playSound('pop'); triggerKiriReaction('good'); renderActiveStage(); }
        else { playSound('boing'); triggerKiriReaction('bad'); labState.selectedSecret = null; showToast('Try the other category!'); renderActiveStage(); }
      }
      function bndL1AddHelper(idx) { labState.trustedAdults.add(idx); playSound('pop'); triggerKiriReaction('good'); renderActiveStage(); }

      function bndL2AddPart(step, text) {
        if (step === labState.iStatementParts.length + 1) { labState.iStatementParts.push(text); playSound('pop'); triggerKiriReaction('good'); renderActiveStage(); }
        else { playSound('boing'); triggerKiriReaction('bad'); showToast(`Tap Part ${labState.iStatementParts.length + 1} next!`); }
      }
      function bndL2Flag(id) { labState.redFlagChecked.add(id); playSound('pop'); triggerKiriReaction('good'); renderActiveStage(); }
      function bndL2Bystander(idx) {
        if (idx === labState.bystanderStep) { labState.bystanderStep++; playSound('pop'); triggerKiriReaction('good'); renderActiveStage(); }
        else { playSound('boing'); triggerKiriReaction('bad'); showToast(`Tap Step ${labState.bystanderStep + 1} next!`); }
      }

      function bndL3SetComfortSlider(val) { labState.comfortSlider = Number(val); if (labState.comfortSlider === 3) playSound('pop'); renderActiveStage(); }
      function bndL3ToggleRespect(key) { if (!labState.respectSwitches) labState.respectSwitches = {}; labState.respectSwitches[key] = !labState.respectSwitches[key]; playSound('pop'); renderActiveStage(); }
      function bndL3ToggleTrap(idx) { if (!labState.chatTrapFlags) labState.chatTrapFlags = {}; labState.chatTrapFlags[idx] = !labState.chatTrapFlags[idx]; playSound('pop'); renderActiveStage(); }
      function bndL3ToggleNetwork(key) { if (!labState.networkSwitches) labState.networkSwitches = {}; labState.networkSwitches[key] = !labState.networkSwitches[key]; playSound('pop'); renderActiveStage(); }

      /* ======================================================================
         11. DIGITAL TECH MODULE 1 (LINE-MATCH L1, FUNCTION L2, SLIDER/SWITCH L3)
         ====================================================================== */
      function renderPartsModule(stage) {
        const lvl = normalizeLvl(state.currentLevel);
        const card = getCurrentCards()[0];

        if (lvl === 1) {
          if (!lineMatchConfig || lineMatchConfig.id !== 'tech_l1_parts') {
            setupLineMatch({
              id: 'tech_l1_parts',
              accentBorder: 'border-sky-300',
              accentBg: 'bg-sky-50/70',
              leftItems: [
                { id: 'p_mon', icon: '🖥️', label: 'Monitor', matchId: 'r_mon' },
                { id: 'p_cpu', icon: '🖲️', label: 'System Unit', matchId: 'r_cpu' },
                { id: 'p_kbd', icon: '⌨️', label: 'Keyboard', matchId: 'r_kbd' },
                { id: 'p_mou', icon: '🖱️', label: 'Mouse', matchId: 'r_mou' }
              ],
              rightItems: [
                { id: 'r_kbd', icon: '✍️', label: 'Types letters & numbers' },
                { id: 'r_mou', icon: '👆', label: 'Points & clicks on screen' },
                { id: 'r_mon', icon: '🖼️', label: 'Shows pictures & words' },
                { id: 'r_cpu', icon: '🧠', label: 'Processes computer tasks' }
              ]
            }, () => completeIsland('parts'));
          }

          stage.innerHTML = `
            <div class="bg-white/95 rounded-[2rem] border-4 border-sky-400 shadow-toy-lg p-6 sm:p-9">
              <div class="flex flex-wrap items-center justify-between gap-4 mb-5">
                <div>
                  <h2 class="font-title font-bold text-2xl sm:text-3xl text-blue-900">1. ${card.title}</h2>
                  <p class="text-sm font-bold text-slate-600">Tap a hardware part on the left, then tap its role on the right to connect a line!</p>
                </div>
                <button type="button" onclick="goHome()" class="btn-toy min-h-[48px] px-5 py-3 rounded-2xl bg-slate-100 border-2 border-slate-300 font-title font-bold text-sm">← Board</button>
              </div>
              ${renderPhysicalBanner(card)}
              ${renderLineMatchHtml()}
              ${renderCompletionFooter('parts', 'Computer Desk Line-Match Complete!')}
            </div>
          `;
          requestAnimationFrame(drawLineMatchSvg);
          return;
        }

        if (lvl === 2) {
          if (!lineMatchConfig || lineMatchConfig.id !== 'tech_l2_parts') {
            setupLineMatch({
              id: 'tech_l2_parts',
              accentBorder: 'border-indigo-300',
              accentBg: 'bg-indigo-50/70',
              leftItems: [
                { id: 'h_cpu', icon: '🧠', label: 'CPU Processor', matchId: 'hr_cpu' },
                { id: 'h_ram', icon: '⚡', label: 'RAM Memory', matchId: 'hr_ram' },
                { id: 'h_ssd', icon: '💾', label: 'SSD Storage', matchId: 'hr_ssd' },
                { id: 'h_gpu', icon: '🎮', label: 'GPU Graphics', matchId: 'hr_gpu' }
              ],
              rightItems: [
                { id: 'hr_ssd', icon: '📁', label: 'Saves files when powered off' },
                { id: 'hr_gpu', icon: '🎨', label: 'Renders visual frames & video' },
                { id: 'hr_cpu', icon: '⚙️', label: 'Runs core instructions' },
                { id: 'hr_ram', icon: '💨', label: 'Holds active data while open' }
              ]
            }, () => completeIsland('parts'));
          }

          stage.innerHTML = `
            <div class="bg-white/95 rounded-[2rem] border-4 border-indigo-500 shadow-toy-lg p-6 sm:p-9">
              <div class="flex flex-wrap items-center justify-between gap-4 mb-5">
                <div>
                  <h2 class="font-title font-bold text-2xl sm:text-3xl text-indigo-950">1. ${card.title}</h2>
                  <p class="text-sm font-bold text-slate-600">Draw lines connecting each internal part to its job!</p>
                </div>
                <button type="button" onclick="goHome()" class="btn-toy min-h-[48px] px-5 py-3 rounded-2xl bg-slate-100 border-2 border-slate-300 font-title font-bold text-sm">← Board</button>
              </div>
              ${renderPhysicalBanner(card)}
              ${renderLineMatchHtml()}
              ${renderCompletionFooter('parts', 'PC Hardware Matcher Complete!')}
            </div>
          `;
          requestAnimationFrame(drawLineMatchSvg);
          return;
        }

        // Level 3: System Tuning Slider + Switches
        const fan = Number(labState.techFanSlider);
        const sw = labState.techSwitches || {};
        const swCount = Object.values(sw).filter(Boolean).length;
        if (fan >= 60 && swCount >= 2) completeIsland('parts');

        stage.innerHTML = `
          <div class="bg-white/95 rounded-[2rem] border-4 border-indigo-700 shadow-toy-lg p-6 sm:p-9">
            <div class="flex flex-wrap items-center justify-between gap-4 mb-5">
              <div>
                <h2 class="font-title font-bold text-2xl sm:text-3xl text-indigo-950">1. ${card.title}</h2>
                <p class="text-sm font-bold text-slate-600">Slide cooling fan speed to 60%+ and toggle both system switches ON!</p>
              </div>
              <button type="button" onclick="goHome()" class="btn-toy min-h-[48px] px-5 py-3 rounded-2xl bg-slate-100 border-2 border-slate-300 font-title font-bold text-sm">← Board</button>
            </div>
            ${renderPhysicalBanner(card)}

            <div class="grid grid-cols-1 md:grid-cols-2 gap-6 max-w-3xl mx-auto">
              <div class="bg-sky-50 border-2 border-sky-200 rounded-3xl p-6">
                <div class="font-title font-bold text-lg text-slate-900 mb-2">🌀 Cooling Fan Speed: ${fan}%</div>
                <input type="range" min="20" max="100" step="20" value="${fan}" oninput="techL3SetFan(this.value)" class="w-full h-3 accent-blue-600 cursor-pointer mb-3" />
                <div class="text-xs font-bold text-slate-600">Target: 60% or higher during heavy work.</div>
              </div>

              <div class="bg-slate-50 border-2 border-slate-200 rounded-3xl p-6 space-y-3">
                <div class="font-title font-bold text-base text-slate-900">🎚️ System Switches (${swCount}/2)</div>
                ${[
                  { key: 'backup', label: 'Auto-Save & Backup Enabled' },
                  { key: 'vents', label: 'Air Vents Clear of Dust' }
                ].map(item => {
                  const on = !!sw[item.key];
                  return `
                    <button type="button" onclick="techL3ToggleSwitch('${item.key}')" class="btn-toy min-h-[54px] w-full px-4 py-2.5 rounded-xl border-2 flex items-center justify-between ${on ? 'bg-blue-600 border-blue-800 text-white' : 'bg-white border-slate-300 text-slate-900'}">
                      <span class="font-title font-bold text-xs sm:text-sm">${item.label}</span>
                      <span class="font-title font-bold text-xs">${on ? 'ON' : 'OFF'}</span>
                    </button>
                  `;
                }).join('')}
              </div>
            </div>
            ${renderCompletionFooter('parts', 'System Tuning Lab Complete!')}
          </div>
        `;
      }

      function techL3SetFan(val) { labState.techFanSlider = Number(val); if (labState.techFanSlider >= 60) playSound('pop'); renderActiveStage(); }
      function techL3ToggleSwitch(key) { if (!labState.techSwitches) labState.techSwitches = {}; labState.techSwitches[key] = !labState.techSwitches[key]; playSound('pop'); renderActiveStage(); }

      /* ======================================================================
         12. DIGITAL TECH MODULE 2 (MOUSE L1, FILE ORGANIZER L2, LINE-MATCH L3)
         ====================================================================== */
      const SORT_ITEMS = [
        { id: 'apple', icon: '🍎', nameEn: 'Apple', bin: 'food' },
        { id: 'mouse', icon: '🖱️', nameEn: 'Mouse', bin: 'tech' },
        { id: 'mango', icon: '🥭', nameEn: 'Mango', bin: 'food' },
        { id: 'keyboard', icon: '⌨️', nameEn: 'Keyboard', bin: 'tech' },
        { id: 'banana', icon: '🍌', nameEn: 'Banana', bin: 'food' },
        { id: 'monitor', icon: '🖥️', nameEn: 'Monitor', bin: 'tech' }
      ];
      let poppedBubbles = new Set();
      let eggTaps = [0, 0, 0];
      let selectedSortItem = null;
      let sortedItems = {};

      const L2_FILES = [
        { id: 'essay', icon: '📝', name: 'Essay.docx', folder: 'docs' },
        { id: 'song', icon: '🎵', name: 'MusicTrack.mp3', folder: 'media' },
        { id: 'game', icon: '🐍', name: 'SnakeGame.py', folder: 'code' },
        { id: 'report', icon: '📊', name: 'ScienceLab.pdf', folder: 'docs' },
        { id: 'photo', icon: '🖼️', name: 'PosterArt.png', folder: 'media' },
        { id: 'web', icon: '🌐', name: 'Index.html', folder: 'code' }
      ];
      let l2SelectedFolder = null;
      let l2SortedFiles = {};

      function renderMouseModule(stage) {
        const lvl = normalizeLvl(state.currentLevel);
        if (lvl === 2) { renderLevel2FilesModule(stage); return; }
        if (lvl === 3) { renderLevel3LineMatchFiles(stage); return; }

        const card = getCurrentCards()[1];
        const bubbleItems = ['🐠', '⭐', '🦋', '🐬', '🌸', '🐢'];
        const eggPets = [{ pet: '🐥', name: 'Chick' }, { pet: '🐢', name: 'Turtle' }, { pet: '🦖', name: 'Dino' }];
        const mouseDone = poppedBubbles.size >= 6 && eggTaps.every(t => t >= 2) && Object.keys(sortedItems).length >= SORT_ITEMS.length;
        if (mouseDone) completeIsland('mouse');

        stage.innerHTML = `
          <div class="bg-white/95 rounded-[2rem] border-4 border-teal-400 shadow-toy-lg p-6 sm:p-9">
            <div class="flex flex-wrap items-center justify-between gap-4 mb-5">
              <div>
                <h2 class="font-title font-bold text-2xl sm:text-3xl text-teal-900">2. ${card.title}</h2>
                <p class="text-sm font-bold text-slate-600">Pop 6 bubbles, double-click 3 eggs, and sort 6 items into baskets!</p>
              </div>
              <button type="button" onclick="goHome()" class="btn-toy min-h-[48px] px-5 py-3 rounded-2xl bg-slate-100 border-2 border-slate-300 font-title font-bold text-sm">← Board</button>
            </div>
            ${renderPhysicalBanner(card)}

            <div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <div class="bg-sky-50 border-2 border-sky-200 rounded-3xl p-6">
                <h3 class="font-title font-bold text-lg text-sky-950 mb-4">1. Pop Bubbles (${poppedBubbles.size}/6)</h3>
                <div class="grid grid-cols-3 gap-3 place-items-center">
                  ${bubbleItems.map((ic, idx) => poppedBubbles.has(idx)
                    ? `<div class="w-20 h-20 rounded-full border-2 border-dashed border-sky-300 bg-white/50 flex items-center justify-center text-2xl">💦</div>`
                    : `<button type="button" onclick="popBubble(${idx})" class="soap-bubble bubble-float w-20 h-20 text-3xl flex items-center justify-center cursor-pointer">${ic}</button>`
                  ).join('')}
                </div>
              </div>

              <div class="bg-amber-50 border-2 border-amber-200 rounded-3xl p-6">
                <h3 class="font-title font-bold text-lg text-amber-950 mb-4">2. Double-Click Eggs (${eggTaps.filter(t => t >= 2).length}/3)</h3>
                <div class="grid grid-cols-3 gap-3">
                  ${eggPets.map((item, idx) => {
                    const hatched = eggTaps[idx] >= 2;
                    return `
                      <button type="button" ondblclick="hatchEggDirect(${idx})" onclick="tapEgg(${idx})" class="min-h-[112px] rounded-2xl border-2 flex flex-col items-center justify-center cursor-pointer ${hatched ? 'bg-slate-100 border-slate-400' : 'bg-white border-amber-300'}">
                        <span class="text-4xl">${hatched ? item.pet : eggTaps[idx] === 1 ? '🐣' : '🥚'}</span>
                        <span class="text-xs font-title font-bold mt-1.5">${hatched ? item.name : '2x Click'}</span>
                      </button>
                    `;
                  }).join('')}
                </div>
              </div>

              <div class="bg-emerald-50 border-2 border-emerald-200 rounded-3xl p-6">
                <h3 class="font-title font-bold text-lg text-emerald-950 mb-4">3. Sort into Baskets (${Object.keys(sortedItems).length}/6)</h3>
                <div class="grid grid-cols-3 gap-2 mb-4">
                  ${SORT_ITEMS.map(item => {
                    const done = !!sortedItems[item.id];
                    const active = selectedSortItem === item.id;
                    return `
                      <div draggable="${!done}" ondragstart="onSortDragStart(event, '${item.id}')" onclick="toggleSortItem('${item.id}')" class="min-h-[58px] rounded-xl border-2 flex flex-col items-center justify-center select-none ${done ? 'opacity-25 pointer-events-none' : active ? 'bg-amber-200 border-amber-500 cursor-pointer' : 'bg-white border-slate-300 cursor-grab'}">
                        <span class="text-xl pointer-events-none">${item.icon}</span>
                        <span class="text-[11px] font-bold pointer-events-none">${item.nameEn}</span>
                      </div>
                    `;
                  }).join('')}
                </div>
                <div class="grid grid-cols-2 gap-3">
                  <div ondragover="event.preventDefault()" ondrop="onBasketDrop(event, 'food')" onclick="placeInBin('food')" class="cursor-pointer min-h-[56px] p-3 rounded-2xl border-2 border-dashed border-rose-400 bg-rose-50 text-center font-title font-bold text-xs text-rose-900 flex items-center justify-center">🧺 Food</div>
                  <div ondragover="event.preventDefault()" ondrop="onBasketDrop(event, 'tech')" onclick="placeInBin('tech')" class="cursor-pointer min-h-[56px] p-3 rounded-2xl border-2 border-dashed border-sky-400 bg-sky-50 text-center font-title font-bold text-xs text-sky-900 flex items-center justify-center">💻 Tech</div>
                </div>
              </div>
            </div>
            ${renderCompletionFooter('mouse', 'Mouse & Click Playground Complete!')}
          </div>
        `;
      }

      function renderLevel2FilesModule(stage) {
        const card = getCurrentCards()[1];
        const doneCount = Object.keys(l2SortedFiles).length;
        if (doneCount >= L2_FILES.length) completeIsland('mouse');
        const folders = [
          { id: 'docs', icon: '📄', name: 'Documents (.docx, .pdf)', color: 'border-sky-400 bg-sky-50' },
          { id: 'media', icon: '🎬', name: 'Media (.mp3, .png)', color: 'border-amber-400 bg-amber-50' },
          { id: 'code', icon: '💻', name: 'Code (.py, .html)', color: 'border-emerald-400 bg-emerald-50' }
        ];

        stage.innerHTML = `
          <div class="bg-white/95 rounded-[2rem] border-4 border-teal-500 shadow-toy-lg p-6 sm:p-9">
            <div class="flex flex-wrap items-center justify-between gap-4 mb-5">
              <div>
                <h2 class="font-title font-bold text-2xl sm:text-3xl text-teal-900">2. ${card.title} (${doneCount}/${L2_FILES.length})</h2>
                <p class="text-sm font-bold text-slate-600">Select or drag each file into its matching folder!</p>
              </div>
              <button type="button" onclick="goHome()" class="btn-toy min-h-[48px] px-5 py-3 rounded-2xl bg-slate-100 border-2 border-slate-300 font-title font-bold text-sm">← Board</button>
            </div>
            ${renderPhysicalBanner(card)}

            <div class="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 mb-6">
              ${L2_FILES.map(f => {
                const placed = !!l2SortedFiles[f.id];
                const active = l2SelectedFolder === f.id;
                return `
                  <div draggable="${!placed}" ondragstart="l2DragFile(event, '${f.id}')" onclick="l2SelectFile('${f.id}')" class="min-h-[84px] p-4 rounded-2xl border-2 text-center select-none ${placed ? 'opacity-30 pointer-events-none' : active ? 'bg-amber-100 border-amber-500 ring-4 ring-amber-200 cursor-pointer' : 'bg-white border-slate-300 cursor-grab'}">
                    <div class="text-3xl mb-1">${f.icon}</div>
                    <div class="font-mono font-bold text-xs text-slate-900">${f.name}</div>
                  </div>
                `;
              }).join('')}
            </div>

            <div class="grid grid-cols-1 md:grid-cols-3 gap-5">
              ${folders.map(fld => `
                <div ondragover="event.preventDefault()" ondrop="l2DropInFolder(event, '${fld.id}')" onclick="l2PlaceInFolder('${fld.id}')" class="cursor-pointer p-5 rounded-3xl border-2 border-dashed ${fld.color} min-h-[150px] flex flex-col justify-between text-center">
                  <div>
                    <div class="text-4xl mb-1">📂 ${fld.icon}</div>
                    <div class="font-title font-bold text-base text-slate-900">${fld.name}</div>
                  </div>
                  <div class="mt-3 flex flex-wrap justify-center gap-1.5">
                    ${L2_FILES.filter(x => x.folder === fld.id && l2SortedFiles[x.id]).map(x => `<span class="font-mono text-xs font-bold bg-white px-2.5 py-1 rounded-xl border border-slate-300">${x.icon} ${x.name}</span>`).join('')}
                  </div>
                </div>
              `).join('')}
            </div>
            ${renderCompletionFooter('mouse', 'File Extension Organizer Complete!')}
          </div>
        `;
      }

      function renderLevel3LineMatchFiles(stage) {
        const card = getCurrentCards()[1];
        if (!lineMatchConfig || lineMatchConfig.id !== 'tech_l3_lines') {
          setupLineMatch({
            id: 'tech_l3_lines',
            accentBorder: 'border-cyan-300',
            accentBg: 'bg-cyan-50/70',
            leftItems: [
              { id: 'tl1', icon: '📝', label: 'Report.docx', matchId: 'tr_doc' },
              { id: 'tl2', icon: '🎵', label: 'Song.mp3', matchId: 'tr_aud' },
              { id: 'tl3', icon: '🌐', label: 'Page.html', matchId: 'tr_web' },
              { id: 'tl4', icon: '🖼️', label: 'Art.png', matchId: 'tr_img' }
            ],
            rightItems: [
              { id: 'tr_web', icon: '🌍', label: 'Web Page Markup File' },
              { id: 'tr_img', icon: '🎨', label: 'Picture / Image File' },
              { id: 'tr_doc', icon: '📄', label: 'Text Document File' },
              { id: 'tr_aud', icon: '🎧', label: 'Audio / Music File' }
            ]
          }, () => completeIsland('mouse'));
        }

        stage.innerHTML = `
          <div class="bg-white/95 rounded-[2rem] border-4 border-cyan-700 shadow-toy-lg p-6 sm:p-9">
            <div class="flex flex-wrap items-center justify-between gap-4 mb-5">
              <div>
                <h2 class="font-title font-bold text-2xl sm:text-3xl text-cyan-950">2. ${card.title}</h2>
                <p class="text-sm font-bold text-slate-600">Draw lines connecting each file on the left to its file type on the right!</p>
              </div>
              <button type="button" onclick="goHome()" class="btn-toy min-h-[48px] px-5 py-3 rounded-2xl bg-slate-100 border-2 border-slate-300 font-title font-bold text-sm">← Board</button>
            </div>
            ${renderPhysicalBanner(card)}
            ${renderLineMatchHtml()}
            ${renderCompletionFooter('mouse', 'Line-Match System & Files Complete!')}
          </div>
        `;
        requestAnimationFrame(drawLineMatchSvg);
      }

      function popBubble(idx) { poppedBubbles.add(idx); playSound('pop'); triggerKiriReaction('good'); renderActiveStage(); }
      function tapEgg(idx) { if (eggTaps[idx] < 2) { eggTaps[idx]++; playSound(eggTaps[idx] >= 2 ? 'success' : 'click'); renderActiveStage(); } }
      function hatchEggDirect(idx) { eggTaps[idx] = 2; playSound('success'); triggerKiriReaction('good'); renderActiveStage(); }
      function onSortDragStart(ev, id) { selectedSortItem = id; if (ev.dataTransfer) ev.dataTransfer.setData('text/plain', id); }
      function onBasketDrop(ev, bin) { ev.preventDefault(); const d = ev.dataTransfer?.getData('text/plain'); if (d) selectedSortItem = d; placeInBin(bin); }
      function toggleSortItem(id) { playSound('click'); selectedSortItem = selectedSortItem === id ? null : id; renderActiveStage(); }
      function placeInBin(bin) {
        if (!selectedSortItem) { playSound('boing'); showToast('Tap or drag an item first!'); return; }
        const item = SORT_ITEMS.find(x => x.id === selectedSortItem);
        if (item && item.bin === bin) { sortedItems[item.id] = true; selectedSortItem = null; playSound('pop'); triggerKiriReaction('good'); renderActiveStage(); }
        else { playSound('boing'); triggerKiriReaction('bad'); selectedSortItem = null; showToast('Try the other basket!'); renderActiveStage(); }
      }
      function l2SelectFile(id) { playSound('click'); l2SelectedFolder = l2SelectedFolder === id ? null : id; renderActiveStage(); }
      function l2DragFile(ev, id) { l2SelectedFolder = id; if (ev.dataTransfer) ev.dataTransfer.setData('text/plain', id); }
      function l2DropInFolder(ev, folderId) { ev.preventDefault(); const d = ev.dataTransfer?.getData('text/plain'); if (d) l2SelectedFolder = d; l2PlaceInFolder(folderId); }
      function l2PlaceInFolder(folderId) {
        if (!l2SelectedFolder) { playSound('boing'); showToast('Select a file first!'); return; }
        const f = L2_FILES.find(x => x.id === l2SelectedFolder);
        if (f && f.folder === folderId) { l2SortedFiles[f.id] = true; l2SelectedFolder = null; playSound('pop'); triggerKiriReaction('good'); renderActiveStage(); }
        else { playSound('boing'); triggerKiriReaction('bad'); l2SelectedFolder = null; showToast('Check the file extension!'); renderActiveStage(); }
      }

      /* ======================================================================
         13. DIGITAL TECH MODULE 3 (PRINTER L1, SHORTCUTS L2, PRINT LAB L3)
         ====================================================================== */
      const PRINT_PICTURES = [
        { id: 'rocket', icon: '🚀', title: 'Space Rocket', desc: 'Blast off to the stars!' },
        { id: 'temple', icon: '🛕', title: 'Golden Temple', desc: 'Heritage artwork!' },
        { id: 'rainbow', icon: '🌈', title: 'Happy Rainbow', desc: 'Bright colors in the sky!' }
      ];
      let selectedPictureId = null;
      let printedPictureId = null;
      let isPrintingNow = false;

      const L2_SHORTCUTS = [
        { id: 'copy', keys: 'Ctrl + C', title: 'Copy Selected Text' },
        { id: 'paste', keys: 'Ctrl + V', title: 'Paste Copied Text' },
        { id: 'undo', keys: 'Ctrl + Z', title: 'Undo Accidental Mistake' },
        { id: 'save', keys: 'Ctrl + S', title: 'Save Document Safely' }
      ];
      let l2TaskIndex = 0;
      let l2ShortcutClipboard = '';
      let l2ShortcutDone = [];
      let l2EditorLines = ['Welcome to Handa Academy!', 'Today we are learning real computer shortcuts.'];

      function renderPrinterModule(stage) {
        const lvl = normalizeLvl(state.currentLevel);
        if (lvl === 2) { renderLevel2ShortcutsModule(stage); return; }
        if (lvl === 3) { renderLevel3PrintLab(stage); return; }

        const card = getCurrentCards()[2];
        const chosenPic = PRINT_PICTURES.find(p => p.id === selectedPictureId);
        const printedPic = PRINT_PICTURES.find(p => p.id === printedPictureId);

        stage.innerHTML = `
          <div class="bg-white/95 rounded-[2rem] border-4 border-amber-400 shadow-toy-lg p-6 sm:p-9">
            <div class="flex flex-wrap items-center justify-between gap-4 mb-5">
              <div>
                <h2 class="font-title font-bold text-2xl sm:text-3xl text-amber-900">3. ${card.title}</h2>
                <p class="text-sm font-bold text-slate-600">Select a picture on the left, then tap Print Picture!</p>
              </div>
              <button type="button" onclick="goHome()" class="btn-toy min-h-[48px] px-5 py-3 rounded-2xl bg-slate-100 border-2 border-slate-300 font-title font-bold text-sm">← Board</button>
            </div>
            ${renderPhysicalBanner(card)}

            <div class="grid grid-cols-1 lg:grid-cols-12 gap-7 items-center">
              <div class="lg:col-span-5 space-y-3.5">
                ${PRINT_PICTURES.map(pic => `
                  <button type="button" onclick="togglePrintPicture('${pic.id}')" class="btn-toy min-h-[64px] w-full p-4 rounded-2xl border-2 flex items-center gap-3.5 text-left ${selectedPictureId === pic.id ? 'border-amber-500 bg-amber-50 ring-4 ring-amber-200' : 'border-slate-200 bg-slate-50 hover:bg-white'}">
                    <span class="text-4xl">${pic.icon}</span>
                    <span class="font-title font-bold text-base text-slate-900">${pic.title}</span>
                  </button>
                `).join('')}

                <button type="button" onclick="runPrinterJob()" ${!chosenPic || isPrintingNow ? 'disabled' : ''} class="btn-toy min-h-[56px] w-full rounded-2xl font-title font-bold text-lg flex items-center justify-center gap-2 ${chosenPic && !isPrintingNow ? 'bg-amber-500 hover:bg-amber-400 border-2 border-amber-700 text-white' : 'bg-slate-200 text-slate-400 cursor-not-allowed'}">
                  <span>🖨️</span>
                  <span>${isPrintingNow ? 'Printing...' : 'Print Picture!'}</span>
                </button>
              </div>

              <div class="lg:col-span-7 flex flex-col items-center justify-center">
                <div class="w-full max-w-md ${isPrintingNow ? 'animate-printer-hum' : ''}">
                  <div class="bg-gradient-to-b from-slate-100 to-slate-300 rounded-[2rem] border-4 border-slate-500 shadow-xl p-5 relative z-10">
                    <div class="bg-slate-800 rounded-2xl px-5 py-3 mb-4 flex items-center justify-between text-xs font-title font-bold text-slate-200">
                      <span>${isPrintingNow ? 'Printing Page...' : printedPic ? 'Print Ready' : 'Handa Printer'}</span>
                      <span>Ready</span>
                    </div>
                    <div class="bg-slate-900 h-5 rounded-xl"></div>
                  </div>
                  <div class="w-72 mx-auto -mt-2 pt-3 pb-5 px-4 bg-slate-200 rounded-b-3xl border-x-4 border-b-4 border-slate-400 min-h-[190px] overflow-hidden flex flex-col items-center justify-center">
                    ${printedPic ? `
                      <div class="w-full bg-white border-2 border-slate-300 rounded-b-2xl shadow-lg p-5 text-center animate-paper-out">
                        <div class="text-5xl mb-1.5">${printedPic.icon}</div>
                        <div class="font-title font-bold text-lg text-slate-900">${printedPic.title}</div>
                        <p class="text-xs font-bold text-slate-500 mt-1">${printedPic.desc}</p>
                      </div>
                    ` : `<div class="text-slate-400 font-title font-bold text-sm">Paper output tray ready</div>`}
                  </div>
                </div>
              </div>
            </div>
            ${renderCompletionFooter('printer', 'Picture Printed!')}
          </div>
        `;
      }

      function renderLevel2ShortcutsModule(stage) {
        const card = getCurrentCards()[2];
        const allDone = l2ShortcutDone.length >= L2_SHORTCUTS.length;
        const current = L2_SHORTCUTS[Math.min(l2TaskIndex, L2_SHORTCUTS.length - 1)];

        stage.innerHTML = `
          <div class="bg-white/95 rounded-[2rem] border-4 border-amber-500 shadow-toy-lg p-6 sm:p-9">
            <div class="flex flex-wrap items-center justify-between gap-4 mb-5">
              <div>
                <h2 class="font-title font-bold text-2xl sm:text-3xl text-amber-900">3. ${card.title} (${l2ShortcutDone.length}/4)</h2>
                <p class="text-sm font-bold text-slate-600">Press the keyboard shortcut (or tap the shortcut key) in order!</p>
              </div>
              <button type="button" onclick="goHome()" class="btn-toy min-h-[48px] px-5 py-3 rounded-2xl bg-slate-100 border-2 border-slate-300 font-title font-bold text-sm">← Board</button>
            </div>
            ${renderPhysicalBanner(card)}

            <div class="grid grid-cols-1 lg:grid-cols-2 gap-6 items-center">
              <div class="bg-amber-50 border-2 border-amber-200 rounded-3xl p-6">
                <div class="text-xs font-title font-bold uppercase text-amber-700 mb-1">Step ${Math.min(l2TaskIndex + 1, 4)} of 4:</div>
                <h3 class="font-title font-bold text-2xl text-slate-900 mb-5">${allDone ? 'All Shortcuts Complete!' : current.title}</h3>
                <div class="grid grid-cols-2 gap-3">
                  ${L2_SHORTCUTS.map((sc, idx) => {
                    const done = l2ShortcutDone.includes(sc.id);
                    const isCur = !allDone && idx === l2TaskIndex;
                    return `
                      <button type="button" onclick="triggerL2Shortcut('${sc.id}')" class="btn-toy min-h-[68px] p-4 rounded-2xl border-2 text-center ${done ? 'bg-slate-100 border-slate-400 text-slate-900' : isCur ? 'bg-amber-300 border-amber-700 text-slate-950 ring-4 ring-amber-200' : 'bg-white border-slate-200 text-slate-700'}">
                        <div class="font-mono font-bold text-base">${sc.keys}</div>
                        <div class="text-xs font-bold mt-1">${done ? 'Done ✓' : sc.title}</div>
                      </button>
                    `;
                  }).join('')}
                </div>
              </div>

              <div class="bg-slate-900 text-white rounded-3xl p-6 border-4 border-slate-700 min-h-[250px] flex flex-col justify-between">
                <div class="flex items-center justify-between border-b border-slate-700 pb-3 text-xs font-mono">
                  <span class="text-sky-400">📄 Handa_Notes.docx ${l2ShortcutDone.includes('save') ? '• Saved' : ''}</span>
                  <span class="text-amber-300">Clipboard: ${l2ShortcutClipboard || '(empty)'}</span>
                </div>
                <div class="my-4 space-y-2 bg-slate-950 p-4 rounded-2xl border border-slate-800 font-mono text-xs sm:text-sm">
                  ${l2EditorLines.map((line, i) => `<div class="${i === 0 ? 'bg-sky-500/25 border-l-4 border-sky-400 pl-2 py-1 text-sky-200' : 'text-emerald-300 pl-3'}">${line}</div>`).join('')}
                </div>
                <div class="text-xs text-slate-400 text-center">Try Ctrl+C, Ctrl+V, Ctrl+Z, and Ctrl+S!</div>
              </div>
            </div>
            ${renderCompletionFooter('printer', 'Shortcut Studio Complete!')}
          </div>
        `;
      }

      function renderLevel3PrintLab(stage) {
        const card = getCurrentCards()[2];
        const copies = Number(labState.printCopies);
        const colorOn = !!labState.printColor;
        if (labState.printDone) completeIsland('printer');

        stage.innerHTML = `
          <div class="bg-white/95 rounded-[2rem] border-4 border-amber-600 shadow-toy-lg p-6 sm:p-9">
            <div class="flex flex-wrap items-center justify-between gap-4 mb-5">
              <div>
                <h2 class="font-title font-bold text-2xl sm:text-3xl text-amber-950">3. ${card.title}</h2>
                <p class="text-sm font-bold text-slate-600">Slide copies to 2+, choose color or grayscale switch, and run Print!</p>
              </div>
              <button type="button" onclick="goHome()" class="btn-toy min-h-[48px] px-5 py-3 rounded-2xl bg-slate-100 border-2 border-slate-300 font-title font-bold text-sm">← Board</button>
            </div>
            ${renderPhysicalBanner(card)}

            <div class="grid grid-cols-1 md:grid-cols-2 gap-6 max-w-3xl mx-auto">
              <div class="bg-amber-50 border-2 border-amber-200 rounded-3xl p-6 space-y-4">
                <div>
                  <div class="font-title font-bold text-lg text-slate-900 mb-2">📄 Copies: ${copies}</div>
                  <input type="range" min="1" max="5" step="1" value="${copies}" oninput="techL3SetCopies(this.value)" class="w-full h-3 accent-amber-600 cursor-pointer" />
                </div>
                <button type="button" onclick="techL3ToggleColor()" class="btn-toy min-h-[52px] w-full px-4 py-2.5 rounded-xl border-2 font-title font-bold text-sm ${colorOn ? 'bg-amber-500 border-amber-700 text-white' : 'bg-white border-slate-300 text-slate-900'}">
                  Color Mode: ${colorOn ? 'Full Color (ON)' : 'Grayscale'}
                </button>
              </div>

              <div class="bg-slate-50 border-2 border-slate-200 rounded-3xl p-6 flex flex-col justify-between text-center">
                <div>
                  <div class="text-4xl mb-2">🖨️</div>
                  <div class="font-title font-bold text-lg text-slate-900">Ready: ${copies} ${copies === 1 ? 'Copy' : 'Copies'} (${colorOn ? 'Color' : 'Grayscale'})</div>
                </div>
                <button type="button" onclick="techL3RunPrint()" class="btn-toy min-h-[54px] w-full mt-4 rounded-2xl bg-amber-600 hover:bg-amber-500 border-2 border-amber-800 text-white font-title font-bold text-base">
                  ${labState.printDone ? 'Printed ✓' : 'Send Print Job'}
                </button>
              </div>
            </div>
            ${renderCompletionFooter('printer', 'Print Queue Lab Complete!')}
          </div>
        `;
      }

      function togglePrintPicture(id) { if (!isPrintingNow) { playSound('click'); selectedPictureId = selectedPictureId === id ? null : id; renderActiveStage(); } }
      function runPrinterJob() {
        if (!selectedPictureId || isPrintingNow) return;
        playSound('pop'); isPrintingNow = true; printedPictureId = null; renderActiveStage();
        setTimeout(() => { isPrintingNow = false; printedPictureId = selectedPictureId; completeIsland('printer'); renderActiveStage(); }, 900);
      }
      function triggerL2Shortcut(id) {
        const expected = L2_SHORTCUTS[l2TaskIndex];
        if (!expected) return;
        if (id === expected.id) {
          playSound('pop'); triggerKiriReaction('good');
          if (id === 'copy') l2ShortcutClipboard = 'Welcome to Handa Academy!';
          else if (id === 'paste') { l2EditorLines.push('Welcome to Handa Academy! (Pasted)'); l2EditorLines.push('EXTRA_LINE_TO_UNDO'); }
          else if (id === 'undo') l2EditorLines.pop();
          else if (id === 'save') l2EditorLines.push('Saved to storage.');
          if (!l2ShortcutDone.includes(id)) l2ShortcutDone.push(id);
          l2TaskIndex++;
          if (l2ShortcutDone.length >= L2_SHORTCUTS.length) completeIsland('printer');
          renderActiveStage();
        } else { playSound('boing'); triggerKiriReaction('bad'); showToast(`Use ${expected.keys} next!`); }
      }
      function techL3SetCopies(val) { labState.printCopies = Number(val); playSound('click'); renderActiveStage(); }
      function techL3ToggleColor() { labState.printColor = !labState.printColor; playSound('pop'); renderActiveStage(); }
      function techL3RunPrint() { labState.printDone = true; playSound('pop'); triggerKiriReaction('good'); renderActiveStage(); }

      window.addEventListener('keydown', (e) => {
        if (normalizeLvl(state.currentLevel) === 2 && state.activeModule === 'printer' && (e.ctrlKey || e.metaKey)) {
          const k = e.key.toLowerCase();
          if (['c', 'v', 'z', 's'].includes(k)) { e.preventDefault(); triggerL2Shortcut({ c: 'copy', v: 'paste', z: 'undo', s: 'save' }[k]); }
        }
      });

      /* ======================================================================
         14. DIGITAL TECH MODULE 4 (HABITS L1, PASSWORD/SCAM L2, TRAP RADAR L3)
         ====================================================================== */
      const SAFETY_LEVEL_1 = [
        { id: 'posture', icon: '🪑', title: 'Sit Up Straight', body: 'Keep your back straight and eyes comfortable from the screen.' },
        { id: 'breaks', icon: '⏰', title: 'Rest Your Eyes', body: 'Look away from the screen regularly to rest your eyes and stretch.' },
        { id: 'clean', icon: '🤲', title: 'Clean Hands & No Spills', body: 'Use clean hands and keep drinks safely away from devices.' },
        { id: 'adult', icon: '🛡️', title: 'Ask a Trusted Adult', body: 'Ask a teacher or parent when unsure about a link or message.' }
      ];

      let l2TestPassword = '';
      let l2PhishChoices = {};
      const L2_SCENARIOS = [
        { id: 'scam1', text: '🎁 "Click free-coins-now.xyz and type your password to claim a prize!"', isScam: true, reason: 'Scam trap! Never enter passwords on prize links.' },
        { id: 'safe1', text: '🏫 "Class note: Bring your notebook to tomorrow’s lesson."', isScam: false, reason: 'Normal school reminder.' },
        { id: 'scam2', text: '⚠️ "URGENT: Your account closes in 5 minutes unless you send your PIN!"', isScam: true, reason: 'Fake urgency is a common scam trick.' }
      ];

      function evaluatePasswordStrength(pw) {
        let score = 0;
        if (pw.length >= 8) score++;
        if (pw.length >= 10) score++;
        if (/[A-Z]/.test(pw) && /[a-z]/.test(pw)) score++;
        if (/[0-9]/.test(pw)) score++;
        if (/[^A-Za-z0-9]/.test(pw)) score++;
        return score;
      }

      function renderSafetyModule(stage) {
        const lvl = normalizeLvl(state.currentLevel);
        if (lvl === 2) { renderLevel2CyberLab(stage); return; }
        if (lvl === 3) { renderLevel3PrivacyLab(stage); return; }

        const card = getCurrentCards()[3];
        const discovered = state.safetyByLevel[1] || [];
        if (SAFETY_LEVEL_1.every(c => discovered.includes(c.id))) completeIsland('safety');

        stage.innerHTML = `
          <div class="bg-white/95 rounded-[2rem] border-4 border-rose-400 shadow-toy-lg p-6 sm:p-9">
            <div class="flex flex-wrap items-center justify-between gap-4 mb-5">
              <div>
                <h2 class="font-title font-bold text-2xl sm:text-3xl text-rose-800">4. ${card.title} (${discovered.length}/4)</h2>
                <p class="text-sm font-bold text-slate-600">Tap each habit card and practice healthy posture!</p>
              </div>
              <button type="button" onclick="goHome()" class="btn-toy min-h-[48px] px-5 py-3 rounded-2xl bg-slate-100 border-2 border-slate-300 font-title font-bold text-sm">← Board</button>
            </div>
            ${renderPhysicalBanner(card)}

            <div class="grid grid-cols-1 sm:grid-cols-2 gap-6">
              ${SAFETY_LEVEL_1.map(c => {
                const seen = discovered.includes(c.id);
                return `
                  <button type="button" onclick="toggleSafetyCard('${c.id}')" class="btn-toy min-h-[124px] p-6 rounded-3xl border-2 text-left ${seen ? 'bg-slate-100 border-slate-400' : 'bg-slate-50 border-slate-200 hover:bg-white'}">
                    <div class="flex items-center justify-between mb-3">
                      <span class="text-5xl">${c.icon}</span>
                      <span class="text-base font-title font-bold text-slate-700">${seen ? '✓' : 'Tap'}</span>
                    </div>
                    <h3 class="font-title font-bold text-xl text-slate-900 mb-1.5">${c.title}</h3>
                    <p class="text-sm font-bold text-slate-700">${c.body}</p>
                  </button>
                `;
              }).join('')}
            </div>
            ${renderCompletionFooter('safety', 'Healthy Posture & Habits Complete!')}
          </div>
        `;
      }

      function renderLevel2CyberLab(stage) {
        const card = getCurrentCards()[3];
        const pwScore = evaluatePasswordStrength(l2TestPassword);
        const pwStrong = pwScore >= 4;
        const allScenariosSolved = L2_SCENARIOS.every(s => l2PhishChoices[s.id] === true);
        if (pwStrong && allScenariosSolved) completeIsland('safety');

        stage.innerHTML = `
          <div class="bg-white/95 rounded-[2rem] border-4 border-rose-500 shadow-toy-lg p-6 sm:p-9">
            <div class="flex flex-wrap items-center justify-between gap-4 mb-5">
              <div>
                <h2 class="font-title font-bold text-2xl sm:text-3xl text-rose-800">4. ${card.title}</h2>
                <p class="text-sm font-bold text-slate-600">Test a strong password and check each message!</p>
              </div>
              <button type="button" onclick="goHome()" class="btn-toy min-h-[48px] px-5 py-3 rounded-2xl bg-slate-100 border-2 border-slate-300 font-title font-bold text-sm">← Board</button>
            </div>
            ${renderPhysicalBanner(card)}

            <div class="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <div class="lg:col-span-5 bg-rose-50 border-2 border-rose-200 rounded-3xl p-6">
                <h3 class="font-title font-bold text-xl text-rose-950 mb-2">1. Password Strength Tester</h3>
                <p class="text-xs font-bold text-slate-600 mb-3">Use 10+ characters, uppercase &amp; lowercase, numbers &amp; a symbol:</p>
                <input type="text" value="${l2TestPassword.replace(/"/g, '&quot;')}" oninput="updateL2Password(this.value)" placeholder="Type a strong password..." class="w-full min-h-[48px] px-4 rounded-2xl border-2 border-rose-300 font-mono font-bold text-base bg-white mb-3" />
                <div class="w-full h-3 bg-slate-200 rounded-full overflow-hidden mb-3">
                  <div id="l2-pw-bar" class="h-full transition-all bg-sky-600" style="width:${Math.min(100, pwScore * 20)}%"></div>
                </div>
                <div id="l2-pw-rules" class="space-y-1 text-xs font-bold">
                  <div class="${l2TestPassword.length >= 10 ? 'text-slate-900' : 'text-slate-500'}">${l2TestPassword.length >= 10 ? '✓' : '○'} 10+ characters</div>
                  <div class="${/[A-Z]/.test(l2TestPassword) && /[a-z]/.test(l2TestPassword) ? 'text-slate-900' : 'text-slate-500'}">${/[A-Z]/.test(l2TestPassword) && /[a-z]/.test(l2TestPassword) ? '✓' : '○'} Uppercase &amp; lowercase</div>
                  <div class="${/[0-9]/.test(l2TestPassword) && /[^A-Za-z0-9]/.test(l2TestPassword) ? 'text-slate-900' : 'text-slate-500'}">${/[0-9]/.test(l2TestPassword) && /[^A-Za-z0-9]/.test(l2TestPassword) ? '✓' : '○'} Number &amp; symbol</div>
                </div>
              </div>

              <div class="lg:col-span-7 bg-sky-50 border-2 border-sky-200 rounded-3xl p-6 space-y-3">
                <h3 class="font-title font-bold text-xl text-sky-950">2. Message Check</h3>
                ${L2_SCENARIOS.map(sc => {
                  const solved = l2PhishChoices[sc.id] === true;
                  return `
                    <div class="p-4 rounded-2xl border-2 ${solved ? 'bg-slate-100 border-slate-400' : 'bg-white border-slate-200'}">
                      <p class="font-bold text-xs sm:text-sm text-slate-900 mb-2.5">${sc.text}</p>
                      ${solved ? `<div class="text-xs font-bold text-slate-800">✓ ${sc.reason}</div>` : `
                        <div class="flex gap-3">
                          <button type="button" onclick="checkL2Phish('${sc.id}', false)" class="btn-toy min-h-[46px] flex-1 py-2 rounded-xl bg-slate-100 border border-slate-300 font-title font-bold text-xs">Safe</button>
                          <button type="button" onclick="checkL2Phish('${sc.id}', true)" class="btn-toy min-h-[46px] flex-1 py-2 rounded-xl bg-rose-100 border border-rose-300 font-title font-bold text-xs">Risky / Scam</button>
                        </div>
                      `}
                    </div>
                  `;
                }).join('')}
              </div>
            </div>
            ${renderCompletionFooter('safety', 'Password & Scam Spotter Complete!')}
          </div>
        `;
      }

      function renderLevel3PrivacyLab(stage) {
        const card = getCurrentCards()[3];
        const sw = labState.privacySwitches || {};
        const count = Object.values(sw).filter(Boolean).length;
        if (count >= 3) completeIsland('safety');

        stage.innerHTML = `
          <div class="bg-white/95 rounded-[2rem] border-4 border-rose-700 shadow-toy-lg p-6 sm:p-9">
            <div class="flex flex-wrap items-center justify-between gap-4 mb-5">
              <div>
                <h2 class="font-title font-bold text-2xl sm:text-3xl text-rose-950">4. ${card.title} (${count}/3)</h2>
                <p class="text-sm font-bold text-slate-600">Turn ON all 3 privacy switches to protect student accounts!</p>
              </div>
              <button type="button" onclick="goHome()" class="btn-toy min-h-[48px] px-5 py-3 rounded-2xl bg-slate-100 border-2 border-slate-300 font-title font-bold text-sm">← Board</button>
            </div>
            ${renderPhysicalBanner(card)}

            <div class="grid grid-cols-1 md:grid-cols-3 gap-5">
              ${[
                { key: 'loc', label: 'Location Off in Games & Apps' },
                { key: 'lock', label: 'Lock Screen When Stepping Away' },
                { key: 'ask', label: 'Ask Adult Before Sharing Info' }
              ].map(item => {
                const on = !!sw[item.key];
                return `
                  <button type="button" onclick="techL3TogglePrivacy('${item.key}')" class="btn-toy min-h-[112px] p-6 rounded-3xl border-2 text-left flex flex-col justify-between ${on ? 'bg-slate-900 border-slate-950 text-white' : 'bg-rose-50/70 border-rose-300 text-slate-900'}">
                    <span class="font-title font-bold text-base">${item.label}</span>
                    <span class="font-title font-bold text-xs mt-4 px-3 py-1 rounded-full self-start ${on ? 'bg-sky-500 text-white' : 'bg-white text-slate-700 border border-slate-300'}">${on ? 'ON' : 'OFF'}</span>
                  </button>
                `;
              }).join('')}
            </div>
            ${renderCompletionFooter('safety', 'Privacy Switches Complete!')}
          </div>
        `;
      }

      function toggleSafetyCard(id) {
        const list = state.safetyByLevel[1] || [];
        if (!list.includes(id)) { list.push(id); state.safetyByLevel[1] = list; saveState(); }
        playSound('pop'); triggerKiriReaction('good'); renderActiveStage();
      }
      function updateL2Password(val) {
        l2TestPassword = val;
        const pwScore = evaluatePasswordStrength(val);
        const bar = document.getElementById('l2-pw-bar');
        const rules = document.getElementById('l2-pw-rules');
        if (bar) { bar.style.width = `${Math.min(100, pwScore * 20)}%`; }
        if (rules) {
          rules.innerHTML = `
            <div class="${val.length >= 10 ? 'text-slate-900' : 'text-slate-500'}">${val.length >= 10 ? '✓' : '○'} 10+ characters</div>
            <div class="${/[A-Z]/.test(val) && /[a-z]/.test(val) ? 'text-slate-900' : 'text-slate-500'}">${/[A-Z]/.test(val) && /[a-z]/.test(val) ? '✓' : '○'} Uppercase &amp; lowercase</div>
            <div class="${/[0-9]/.test(val) && /[^A-Za-z0-9]/.test(val) ? 'text-slate-900' : 'text-slate-500'}">${/[0-9]/.test(val) && /[^A-Za-z0-9]/.test(val) ? '✓' : '○'} Number &amp; symbol</div>
          `;
        }
        if (pwScore >= 4 && L2_SCENARIOS.every(s => l2PhishChoices[s.id])) { completeIsland('safety'); renderActiveStage(); }
      }
      function checkL2Phish(id, userSaysScam) {
        const sc = L2_SCENARIOS.find(s => s.id === id);
        if (sc && sc.isScam === userSaysScam) { playSound('pop'); triggerKiriReaction('good'); l2PhishChoices[id] = true; renderActiveStage(); }
        else { playSound('boing'); triggerKiriReaction('bad'); showToast('Look closely at the message!'); }
      }
      function techL3TogglePrivacy(key) {
        if (!labState.privacySwitches) labState.privacySwitches = {};
        labState.privacySwitches[key] = !labState.privacySwitches[key];
        playSound('pop'); renderActiveStage();
      }

      /* ======================================================================
         15. TYPING BATTLE ARENA:
             LEVEL 1 = SINGLE WORDS
             LEVEL 2 = FULL SENTENCES
             LEVEL 3 = SENTENCES WITH GRAMMAR & PUNCTUATION
             BIDIRECTIONAL ATTACK ANIMATIONS & HP UPDATES
         ====================================================================== */
      const BATTLE_BY_LEVEL = {
        1: [
          { name: 'Slime Glorp', avatar: '👾', weapon: '⚡', sky: 'from-sky-900 via-indigo-950 to-slate-900', prompts: ['CAT', 'SUN'] },
          { name: 'Spark Bot', avatar: '🤖', weapon: '💥', sky: 'from-violet-950 via-purple-900 to-slate-900', prompts: ['KEYS', 'PLAY'] },
          { name: 'Draco Byte', avatar: '🐉', weapon: '🔥', sky: 'from-rose-950 via-amber-950 to-slate-900', prompts: ['HANDA', 'STAR'] }
        ],
        2: [
          { name: 'Cache Bug', avatar: '🪲', weapon: '⚡', sky: 'from-blue-950 via-indigo-950 to-slate-900', prompts: ['I type with two hands', 'Clean hands help us learn'] },
          { name: 'Phish Bot', avatar: '🤖', weapon: '💥', sky: 'from-purple-950 via-fuchsia-950 to-slate-900', prompts: ['Ask before sharing files', 'Strong passwords stay safe'] },
          { name: 'Cyber Hydra', avatar: '🐲', weapon: '🔥', sky: 'from-emerald-950 via-teal-950 to-slate-900', prompts: ['We help friends at school', 'Practice makes skills strong'] }
        ],
        3: [
          { name: 'Syntax Sentinel', avatar: '🛡️', weapon: '⚡', sky: 'from-slate-900 via-blue-950 to-slate-950', prompts: ['First, wash your hands; then, dry them!', 'Did you ask permission before sharing?'] },
          { name: 'Grammar Golem', avatar: '🗿', weapon: '💥', sky: 'from-indigo-950 via-purple-950 to-slate-950', prompts: ['HALO, Sam, and Mia built the project.', 'Always check links: stay safe online!'] },
          { name: 'Omega Core', avatar: '👑', weapon: '🔥', sky: 'from-rose-950 via-slate-950 to-black', prompts: ['Respect boundaries, speak clearly, and ask!', 'Great habits grow every single day.'] }
        ]
      };

      let bossIdx = 0;
      let battleWordIdx = 0;
      let battleCharIdx = 0;
      let kiriHp = 100;
      let monsterHp = 100;
      let attackAnim = null;

      function scheduleBattleAnimReset() {
        clearTimeout(window._battleAnimTimer);
        window._battleAnimTimer = setTimeout(() => {
          attackAnim = null;
          renderActiveStage();
        }, 460);
      }

      function renderKeyboardModule(stage) {
        const lvl = normalizeLvl(state.currentLevel);
        const card = getCurrentCards()[4];
        const bosses = BATTLE_BY_LEVEL[lvl] || BATTLE_BY_LEVEL[1];
        const boss = bosses[bossIdx] || bosses[0];
        const promptStr = boss.prompts[battleWordIdx] || boss.prompts[0];
        const targetChar = promptStr[battleCharIdx] || '';
        const rows = [
          ['Q', 'W', 'E', 'R', 'T', 'Y', 'U', 'I', 'O', 'P'],
          ['A', 'S', 'D', 'F', 'G', 'H', 'J', 'K', 'L'],
          ['Z', 'X', 'C', 'V', 'B', 'N', 'M']
        ];

        const modeLabel = lvl === 1 ? 'Single Words' : lvl === 2 ? 'Full Sentences' : 'Grammar & Punctuation';

        stage.innerHTML = `
          <div class="bg-white/95 rounded-[2rem] border-4 border-emerald-400 shadow-toy-lg p-6 sm:p-9">
            <div class="flex flex-wrap items-center justify-between gap-4 mb-5">
              <div>
                <h2 class="font-title font-bold text-2xl sm:text-3xl text-emerald-900">5. ${card.title} (${modeLabel})</h2>
                <p class="text-sm font-bold text-slate-600">Type each character accurately to attack! Mistakes let the boss counter-attack.</p>
              </div>
              <button type="button" onclick="goHome()" class="btn-toy min-h-[48px] px-5 py-3 rounded-2xl bg-slate-100 border-2 border-slate-300 font-title font-bold text-sm">← Board</button>
            </div>
            ${renderPhysicalBanner(card)}

            <div class="relative overflow-hidden bg-gradient-to-b ${boss.sky} text-white rounded-3xl p-6 mb-6 border-4 border-indigo-400">
              <div class="flex items-center justify-between gap-4 max-w-2xl mx-auto mb-3 text-xs sm:text-sm font-title font-bold">
                <div class="w-40">
                  <div class="flex justify-between mb-1"><span>🐯 HALO</span><span>${kiriHp}%</span></div>
                  <div class="w-full h-3 bg-white/20 rounded-full overflow-hidden">
                    <div class="h-full bg-emerald-400 transition-all duration-300" style="width:${kiriHp}%"></div>
                  </div>
                </div>

                <span class="bg-amber-400/20 border border-amber-300/40 px-3 py-1 rounded-full text-amber-200">Boss ${bossIdx + 1} / 3</span>

                <div class="w-40">
                  <div class="flex justify-between mb-1"><span>${boss.name}</span><span>${Math.max(0, monsterHp)}%</span></div>
                  <div class="w-full h-3 bg-white/20 rounded-full overflow-hidden">
                    <div class="h-full bg-rose-400 transition-all duration-300" style="width:${Math.max(0, monsterHp)}%"></div>
                  </div>
                </div>
              </div>

              ${attackAnim === 'kiri' ? `<div class="animate-projectile absolute top-1/2 -translate-y-1/2 text-4xl z-20">${boss.weapon}</div>` : ''}
              ${attackAnim === 'monster' ? `<div class="animate-counter-projectile absolute top-1/2 -translate-y-1/2 text-4xl z-20">${boss.weapon}</div>` : ''}

              <div class="flex items-center justify-around max-w-xl mx-auto py-3">
                <div class="text-6xl ${attackAnim === 'monster' ? 'animate-kiri-hit' : ''}">🐯👓</div>
                <div class="text-center">
                  <div class="text-xs font-bold text-indigo-200 mb-1">Next Character:</div>
                  <div class="min-w-[64px] h-16 px-3 mx-auto rounded-2xl bg-emerald-400 text-slate-950 font-title font-bold text-2xl sm:text-3xl flex items-center justify-center border-2 border-white">
                    ${targetChar === ' ' ? 'SPACE' : (targetChar || '★')}
                  </div>
                </div>
                <div class="text-6xl ${attackAnim === 'kiri' ? 'animate-monster-hit' : ''}">${monsterHp <= 0 ? '💥' : boss.avatar}</div>
              </div>

              <div class="flex flex-wrap justify-center gap-1.5 sm:gap-2 mt-4">
                ${promptStr.split('').map((ch, i) => `
                  <span class="min-w-[34px] sm:min-w-[40px] h-11 px-1.5 rounded-xl font-title font-bold text-lg sm:text-xl flex items-center justify-center border-2 ${i < battleCharIdx ? 'bg-emerald-500 border-emerald-300 text-white' : i === battleCharIdx ? 'bg-amber-300 border-white text-slate-950' : 'bg-white/10 border-white/25 text-white/75'}">
                    ${ch === ' ' ? '␣' : ch}
                  </span>
                `).join('')}
              </div>
            </div>

            <div class="bg-slate-100 border-2 border-slate-200 rounded-3xl p-4 space-y-2.5">
              ${rows.map(row => `
                <div class="flex flex-wrap justify-center gap-1.5 sm:gap-2">
                  ${row.map(key => {
                    const isTarget = key.toLowerCase() === targetChar.toLowerCase();
                    return `<button type="button" onclick="handleBattleInput(${escapeAttr(JSON.stringify(key))})" class="key-cap min-w-[40px] sm:min-w-[50px] min-h-[50px] px-2.5 rounded-xl border-2 font-title font-bold text-base ${isTarget ? 'target-key' : 'bg-white border-slate-300 text-slate-800'}">${key}</button>`;
                  }).join('')}
                </div>
              `).join('')}
              <div class="flex flex-wrap justify-center gap-2 pt-1">
                <button type="button" onclick="handleBattleInput(' ')" class="btn-toy min-h-[50px] px-8 rounded-xl border-2 font-title font-bold text-sm ${targetChar === ' ' ? 'target-key' : 'bg-white border-slate-300 text-slate-800'}">SPACE</button>
                ${[',', '.', '!', '?', ':', ';'].map(p => `
                  <button type="button" onclick="handleBattleInput(${escapeAttr(JSON.stringify(p))})" class="btn-toy min-w-[46px] min-h-[50px] px-3 rounded-xl border-2 font-title font-bold text-base ${targetChar === p ? 'target-key' : 'bg-white border-slate-300 text-slate-800'}">${p}</button>
                `).join('')}
              </div>
            </div>
            ${renderCompletionFooter('keyboard', 'All 3 Battle Bosses Defeated!')}
          </div>
        `;
      }

      function handleBattleInput(ch) {
        if (state.activeModule !== 'keyboard') return;
        const lvl = normalizeLvl(state.currentLevel);
        const bosses = BATTLE_BY_LEVEL[lvl] || BATTLE_BY_LEVEL[1];
        const boss = bosses[bossIdx] || bosses[0];
        const promptStr = boss.prompts[battleWordIdx] || boss.prompts[0];
        const expected = promptStr[battleCharIdx];
        if (!expected) return;

        const match = lvl === 1
          ? ch.toLowerCase() === expected.toLowerCase()
          : ch === expected;

        if (match) {
          playSound('pop');
          battleCharIdx++;
          attackAnim = 'kiri';
          const totalChars = Math.max(1, boss.prompts.reduce((s, w) => s + w.length, 0));
          const completedBefore = boss.prompts.slice(0, battleWordIdx).reduce((s, w) => s + w.length, 0) + battleCharIdx;
          monsterHp = Math.max(0, 100 - Math.round((completedBefore / totalChars) * 100));

          if (battleCharIdx >= promptStr.length) {
            if (battleWordIdx + 1 < boss.prompts.length) {
              battleWordIdx++;
              battleCharIdx = 0;
            } else if (bossIdx + 1 < bosses.length) {
              playSound('success');
              triggerKiriReaction('good');
              bossIdx++;
              battleWordIdx = 0;
              battleCharIdx = 0;
              monsterHp = 100;
              kiriHp = 100;
            } else {
              monsterHp = 0;
              completeIsland('keyboard');
              bossIdx = 0;
              battleWordIdx = 0;
              battleCharIdx = 0;
              monsterHp = 100;
              kiriHp = 100;
            }
          }
          renderActiveStage();
          scheduleBattleAnimReset();
        } else {
          playSound('boing');
          attackAnim = 'monster';
          kiriHp = Math.max(15, kiriHp - 15);
          triggerKiriReaction('bad');
          showToast(lvl === 3 ? `Check case/punctuation: "${expected === ' ' ? 'SPACE' : expected}"` : `Next: "${expected === ' ' ? 'SPACE' : expected}"`);
          renderActiveStage();
          scheduleBattleAnimReset();
        }
      }

      window.addEventListener('keydown', (e) => {
        if (state.activeModule !== 'keyboard') return;
        if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;
        if (e.key.length === 1) {
          e.preventDefault();
          handleBattleInput(e.key);
        }
      });

      /* ======================================================================
         16. SUBJECT QUIZZES (QUESTIONS BY SUBJECT AND LEVEL)
         ====================================================================== */
      const SUBJECT_QUIZ_BANK = {
  "tech": {
    "1": [
      {
        "q": "Which part shows pictures?",
        "options": [
          {
            "text": "Monitor",
            "correct": true
          },
          {
            "text": "Mouse",
            "correct": false
          },
          {
            "text": "Printer",
            "correct": false
          }
        ]
      },
      {
        "q": "Which part types letters?",
        "options": [
          {
            "text": "Keyboard",
            "correct": true
          },
          {
            "text": "Monitor",
            "correct": false
          },
          {
            "text": "Speaker",
            "correct": false
          }
        ]
      },
      {
        "q": "Which part moves the pointer?",
        "options": [
          {
            "text": "Mouse",
            "correct": true
          },
          {
            "text": "Printer",
            "correct": false
          },
          {
            "text": "Screen",
            "correct": false
          }
        ]
      },
      {
        "q": "What does a printer make?",
        "options": [
          {
            "text": "A copy on paper",
            "correct": true
          },
          {
            "text": "A drink",
            "correct": false
          },
          {
            "text": "A new keyboard",
            "correct": false
          }
        ]
      },
      {
        "q": "Which key makes a space?",
        "options": [
          {
            "text": "Space bar",
            "correct": true
          },
          {
            "text": "Shift",
            "correct": false
          },
          {
            "text": "Backspace",
            "correct": false
          }
        ]
      },
      {
        "q": "How can you open a file with a mouse?",
        "options": [
          {
            "text": "Double-click it",
            "correct": true
          },
          {
            "text": "Shake the mouse",
            "correct": false
          },
          {
            "text": "Turn the screen off",
            "correct": false
          }
        ]
      },
      {
        "q": "What helps your eyes when using a screen?",
        "options": [
          {
            "text": "Take a break and look away",
            "correct": true
          },
          {
            "text": "Keep staring without a break",
            "correct": false
          },
          {
            "text": "Sit as close as possible",
            "correct": false
          }
        ]
      },
      {
        "q": "Where should drinks go when using a computer?",
        "options": [
          {
            "text": "Away from the keyboard",
            "correct": true
          },
          {
            "text": "On the keyboard",
            "correct": false
          },
          {
            "text": "On top of the computer",
            "correct": false
          }
        ]
      }
    ],
    "2": [
      {
        "q": "Which part runs computer instructions?",
        "options": [
          {
            "text": "CPU",
            "correct": true
          },
          {
            "text": "Mouse mat",
            "correct": false
          },
          {
            "text": "Printer paper",
            "correct": false
          }
        ]
      },
      {
        "q": "Which part holds information while a program is running?",
        "options": [
          {
            "text": "RAM",
            "correct": true
          },
          {
            "text": "Printer ink",
            "correct": false
          },
          {
            "text": "Monitor stand",
            "correct": false
          }
        ]
      },
      {
        "q": "Which part keeps saved files when the computer is off?",
        "options": [
          {
            "text": "Storage drive",
            "correct": true
          },
          {
            "text": "RAM",
            "correct": false
          },
          {
            "text": "Mouse",
            "correct": false
          }
        ]
      },
      {
        "q": "Which file is a picture?",
        "options": [
          {
            "text": "photo.png",
            "correct": true
          },
          {
            "text": "song.mp3",
            "correct": false
          },
          {
            "text": "notes.docx",
            "correct": false
          }
        ]
      },
      {
        "q": "Which file is an audio file?",
        "options": [
          {
            "text": "song.mp3",
            "correct": true
          },
          {
            "text": "photo.png",
            "correct": false
          },
          {
            "text": "report.docx",
            "correct": false
          }
        ]
      },
      {
        "q": "Which Windows shortcut copies selected text?",
        "options": [
          {
            "text": "Ctrl + C",
            "correct": true
          },
          {
            "text": "Ctrl + V",
            "correct": false
          },
          {
            "text": "Ctrl + Z",
            "correct": false
          }
        ]
      },
      {
        "q": "Which Windows shortcut pastes copied text?",
        "options": [
          {
            "text": "Ctrl + V",
            "correct": true
          },
          {
            "text": "Ctrl + C",
            "correct": false
          },
          {
            "text": "Ctrl + S",
            "correct": false
          }
        ]
      },
      {
        "q": "What should you do if a message asks for your password?",
        "options": [
          {
            "text": "Do not share it; tell a trusted adult",
            "correct": true
          },
          {
            "text": "Send it quickly",
            "correct": false
          },
          {
            "text": "Post it publicly",
            "correct": false
          }
        ]
      }
    ],
    "3": [
      {
        "q": "A computer has a damaged cable. What should you do?",
        "options": [
          {
            "text": "Tell a trusted adult",
            "correct": true
          },
          {
            "text": "Touch the damaged wires",
            "correct": false
          },
          {
            "text": "Pour water on it",
            "correct": false
          }
        ]
      },
      {
        "q": "Why keep a computer’s air vents clear?",
        "options": [
          {
            "text": "Air can flow around the computer",
            "correct": true
          },
          {
            "text": "To make it collect dust",
            "correct": false
          },
          {
            "text": "To block cooling",
            "correct": false
          }
        ]
      },
      {
        "q": "A file is deleted by mistake. Which habit helps protect your work?",
        "options": [
          {
            "text": "Keeping a backup copy",
            "correct": true
          },
          {
            "text": "Sharing your password",
            "correct": false
          },
          {
            "text": "Leaving the computer wet",
            "correct": false
          }
        ]
      },
      {
        "q": "Which Windows shortcut undoes the last edit?",
        "options": [
          {
            "text": "Ctrl + Z",
            "correct": true
          },
          {
            "text": "Ctrl + V",
            "correct": false
          },
          {
            "text": "Ctrl + C",
            "correct": false
          }
        ]
      },
      {
        "q": "Which sentence is correctly written?",
        "options": [
          {
            "text": "I can type.",
            "correct": true
          },
          {
            "text": "i can type",
            "correct": false
          },
          {
            "text": "Icantype.",
            "correct": false
          }
        ]
      },
      {
        "q": "What is a good way to protect an account?",
        "options": [
          {
            "text": "Use a strong password and keep it private",
            "correct": true
          },
          {
            "text": "Share your password with everyone",
            "correct": false
          },
          {
            "text": "Use your name as your only password",
            "correct": false
          }
        ]
      },
      {
        "q": "A website asks for personal information unexpectedly. What should you do?",
        "options": [
          {
            "text": "Stop and ask a trusted adult",
            "correct": true
          },
          {
            "text": "Enter it immediately",
            "correct": false
          },
          {
            "text": "Send it to everyone",
            "correct": false
          }
        ]
      },
      {
        "q": "Before printing a document, what helps avoid wasted paper?",
        "options": [
          {
            "text": "Check the print preview",
            "correct": true
          },
          {
            "text": "Print many extra copies",
            "correct": false
          },
          {
            "text": "Print without looking",
            "correct": false
          }
        ]
      }
    ]
  },
  "hygiene": {
    "1": [
      {
        "q": "When should you wash your hands?",
        "options": [
          {
            "text": "After using the toilet",
            "correct": true
          },
          {
            "text": "Only once a month",
            "correct": false
          },
          {
            "text": "Only when someone asks",
            "correct": false
          }
        ]
      },
      {
        "q": "What should you use to wash your hands?",
        "options": [
          {
            "text": "Soap and clean running water",
            "correct": true
          },
          {
            "text": "Only a dry towel",
            "correct": false
          },
          {
            "text": "Sand and a leaf",
            "correct": false
          }
        ]
      },
      {
        "q": "How long should you scrub your hands with soap?",
        "options": [
          {
            "text": "At least 20 seconds",
            "correct": true
          },
          {
            "text": "One second",
            "correct": false
          },
          {
            "text": "No time at all",
            "correct": false
          }
        ]
      },
      {
        "q": "How often should you brush your teeth?",
        "options": [
          {
            "text": "Twice a day",
            "correct": true
          },
          {
            "text": "Once a week",
            "correct": false
          },
          {
            "text": "Never",
            "correct": false
          }
        ]
      },
      {
        "q": "How can you cover a cough?",
        "options": [
          {
            "text": "Cough into a bent elbow",
            "correct": true
          },
          {
            "text": "Cough toward a friend",
            "correct": false
          },
          {
            "text": "Do not cover it",
            "correct": false
          }
        ]
      },
      {
        "q": "What should you do with a used tissue?",
        "options": [
          {
            "text": "Put it in a bin",
            "correct": true
          },
          {
            "text": "Leave it on a desk",
            "correct": false
          },
          {
            "text": "Give it to a friend",
            "correct": false
          }
        ]
      },
      {
        "q": "What is a good drink when you are thirsty?",
        "options": [
          {
            "text": "Safe drinking water",
            "correct": true
          },
          {
            "text": "Water from a puddle",
            "correct": false
          },
          {
            "text": "A sugary drink every time",
            "correct": false
          }
        ]
      },
      {
        "q": "Where can mosquitoes breed?",
        "options": [
          {
            "text": "Standing water",
            "correct": true
          },
          {
            "text": "A dry empty container",
            "correct": false
          },
          {
            "text": "A dry towel",
            "correct": false
          }
        ]
      }
    ],
    "2": [
      {
        "q": "Why does soap help when washing hands?",
        "options": [
          {
            "text": "It helps lift dirt and germs so water can rinse them away",
            "correct": true
          },
          {
            "text": "It makes hands invisible",
            "correct": false
          },
          {
            "text": "It replaces rinsing",
            "correct": false
          }
        ]
      },
      {
        "q": "When should you wash your hands before a meal?",
        "options": [
          {
            "text": "Before touching or eating food",
            "correct": true
          },
          {
            "text": "After finishing and leaving",
            "correct": false
          },
          {
            "text": "Only if they look dirty",
            "correct": false
          }
        ]
      },
      {
        "q": "Which toothpaste helps protect teeth?",
        "options": [
          {
            "text": "Fluoride toothpaste",
            "correct": true
          },
          {
            "text": "A sugary drink",
            "correct": false
          },
          {
            "text": "Soap",
            "correct": false
          }
        ]
      },
      {
        "q": "What should you do if you have a toothache?",
        "options": [
          {
            "text": "Tell a trusted adult or dental professional",
            "correct": true
          },
          {
            "text": "Hide it forever",
            "correct": false
          },
          {
            "text": "Ignore it for months",
            "correct": false
          }
        ]
      },
      {
        "q": "After using a tissue for a sneeze, what next?",
        "options": [
          {
            "text": "Bin it and wash your hands",
            "correct": true
          },
          {
            "text": "Put it on a friend’s desk",
            "correct": false
          },
          {
            "text": "Keep using it all day",
            "correct": false
          }
        ]
      },
      {
        "q": "Why is safe water useful during the day?",
        "options": [
          {
            "text": "It helps keep the body hydrated",
            "correct": true
          },
          {
            "text": "It makes handwashing unnecessary",
            "correct": false
          },
          {
            "text": "It replaces every meal",
            "correct": false
          }
        ]
      },
      {
        "q": "What can you do with an unused container collecting rainwater?",
        "options": [
          {
            "text": "Empty it safely",
            "correct": true
          },
          {
            "text": "Leave the water for mosquitoes",
            "correct": false
          },
          {
            "text": "Add rubbish to it",
            "correct": false
          }
        ]
      },
      {
        "q": "Which lunch is more varied?",
        "options": [
          {
            "text": "Rice, vegetables and beans",
            "correct": true
          },
          {
            "text": "Only sweets",
            "correct": false
          },
          {
            "text": "Only soft drink",
            "correct": false
          }
        ]
      }
    ],
    "3": [
      {
        "q": "Which order describes handwashing?",
        "options": [
          {
            "text": "Wet, soap, scrub, rinse, dry",
            "correct": true
          },
          {
            "text": "Dry, rinse, soap, stop",
            "correct": false
          },
          {
            "text": "Soap, dry, rinse, skip scrubbing",
            "correct": false
          }
        ]
      },
      {
        "q": "Which parts of your hands should you clean?",
        "options": [
          {
            "text": "Palms, backs, thumbs and between fingers",
            "correct": true
          },
          {
            "text": "Only fingertips",
            "correct": false
          },
          {
            "text": "Only one palm",
            "correct": false
          }
        ]
      },
      {
        "q": "Which habit helps protect teeth?",
        "options": [
          {
            "text": "Brush twice daily with fluoride toothpaste",
            "correct": true
          },
          {
            "text": "Sip sugary drinks throughout the day",
            "correct": false
          },
          {
            "text": "Skip brushing at night",
            "correct": false
          }
        ]
      },
      {
        "q": "A classmate feels unwell. What should you do?",
        "options": [
          {
            "text": "Tell a trusted adult and offer support",
            "correct": true
          },
          {
            "text": "Hide it from adults",
            "correct": false
          },
          {
            "text": "Make fun of them",
            "correct": false
          }
        ]
      },
      {
        "q": "Which is a useful way to reduce mosquito breeding?",
        "options": [
          {
            "text": "Empty or cover water containers",
            "correct": true
          },
          {
            "text": "Leave containers collecting rainwater",
            "correct": false
          },
          {
            "text": "Store old tyres full of water",
            "correct": false
          }
        ]
      },
      {
        "q": "What makes a lunch more balanced?",
        "options": [
          {
            "text": "A variety of foods and safe water",
            "correct": true
          },
          {
            "text": "Only sweets",
            "correct": false
          },
          {
            "text": "Only a sugary drink",
            "correct": false
          }
        ]
      },
      {
        "q": "Why should you wash hands before preparing food?",
        "options": [
          {
            "text": "To help stop germs getting onto the food",
            "correct": true
          },
          {
            "text": "To make food colder",
            "correct": false
          },
          {
            "text": "To change its colour",
            "correct": false
          }
        ]
      },
      {
        "q": "You find a large uncovered water container. What is a safe next step?",
        "options": [
          {
            "text": "Ask an adult to help cover it",
            "correct": true
          },
          {
            "text": "Try lifting it alone",
            "correct": false
          },
          {
            "text": "Add more rubbish",
            "correct": false
          }
        ]
      }
    ]
  },
  "boundaries": {
    "1": [
      {
        "q": "Before giving someone a hug, what can you do?",
        "options": [
          {
            "text": "Ask first",
            "correct": true
          },
          {
            "text": "Hug them even if they say no",
            "correct": false
          },
          {
            "text": "Pull them closer",
            "correct": false
          }
        ]
      },
      {
        "q": "A friend says no to a hug. What should you do?",
        "options": [
          {
            "text": "Respect their answer",
            "correct": true
          },
          {
            "text": "Keep trying to hug them",
            "correct": false
          },
          {
            "text": "Make fun of them",
            "correct": false
          }
        ]
      },
      {
        "q": "What is personal space?",
        "options": [
          {
            "text": "The space around a person that helps them feel comfortable",
            "correct": true
          },
          {
            "text": "A person’s favourite colour",
            "correct": false
          },
          {
            "text": "A computer game",
            "correct": false
          }
        ]
      },
      {
        "q": "If someone moves away from you, what can you do?",
        "options": [
          {
            "text": "Give them more space",
            "correct": true
          },
          {
            "text": "Follow them closely",
            "correct": false
          },
          {
            "text": "Ignore their feelings",
            "correct": false
          }
        ]
      },
      {
        "q": "Who can help if you feel unsafe?",
        "options": [
          {
            "text": "A trusted adult",
            "correct": true
          },
          {
            "text": "Nobody",
            "correct": false
          },
          {
            "text": "An unknown person online",
            "correct": false
          }
        ]
      },
      {
        "q": "Someone asks you to keep a scary secret. What should you do?",
        "options": [
          {
            "text": "Tell a trusted adult",
            "correct": true
          },
          {
            "text": "Keep it forever",
            "correct": false
          },
          {
            "text": "Stop asking for help",
            "correct": false
          }
        ]
      },
      {
        "q": "Can people have different feelings about personal space?",
        "options": [
          {
            "text": "Yes",
            "correct": true
          },
          {
            "text": "No, everyone is the same",
            "correct": false
          },
          {
            "text": "Only adults have feelings",
            "correct": false
          }
        ]
      },
      {
        "q": "Can someone change their mind about a hug?",
        "options": [
          {
            "text": "Yes",
            "correct": true
          },
          {
            "text": "No",
            "correct": false
          },
          {
            "text": "Only if their friend agrees",
            "correct": false
          }
        ]
      }
    ],
    "2": [
      {
        "q": "Before borrowing someone’s belongings, what should you do?",
        "options": [
          {
            "text": "Ask permission",
            "correct": true
          },
          {
            "text": "Take them quietly",
            "correct": false
          },
          {
            "text": "Hide them",
            "correct": false
          }
        ]
      },
      {
        "q": "A friend says no to a game. What is respectful?",
        "options": [
          {
            "text": "Accept their choice",
            "correct": true
          },
          {
            "text": "Force them to play",
            "correct": false
          },
          {
            "text": "Tease them",
            "correct": false
          }
        ]
      },
      {
        "q": "What is a digital boundary?",
        "options": [
          {
            "text": "A limit about online privacy or contact",
            "correct": true
          },
          {
            "text": "A type of computer screen",
            "correct": false
          },
          {
            "text": "A school lunch rule",
            "correct": false
          }
        ]
      },
      {
        "q": "Before sharing a friend’s photo, what should you do?",
        "options": [
          {
            "text": "Ask their permission",
            "correct": true
          },
          {
            "text": "Post it without asking",
            "correct": false
          },
          {
            "text": "Send it to strangers",
            "correct": false
          }
        ]
      },
      {
        "q": "An online stranger asks for your address. What should you do?",
        "options": [
          {
            "text": "Do not share it; tell a trusted adult",
            "correct": true
          },
          {
            "text": "Send it immediately",
            "correct": false
          },
          {
            "text": "Post it publicly",
            "correct": false
          }
        ]
      },
      {
        "q": "A friend tells you something made them uncomfortable. What can you do?",
        "options": [
          {
            "text": "Listen and help find a trusted adult",
            "correct": true
          },
          {
            "text": "Laugh at them",
            "correct": false
          },
          {
            "text": "Tell them to hide it",
            "correct": false
          }
        ]
      },
      {
        "q": "What makes a surprise different from an unsafe secret?",
        "options": [
          {
            "text": "A surprise is usually happy and will be shared; an unsafe secret can make someone feel scared",
            "correct": true
          },
          {
            "text": "All secrets are always safe",
            "correct": false
          },
          {
            "text": "You must never ask an adult for help",
            "correct": false
          }
        ]
      },
      {
        "q": "If the first adult you tell cannot help, what next?",
        "options": [
          {
            "text": "Tell another trusted adult",
            "correct": true
          },
          {
            "text": "Give up",
            "correct": false
          },
          {
            "text": "Keep it to yourself forever",
            "correct": false
          }
        ]
      }
    ],
    "3": [
      {
        "q": "Someone keeps touching you after you say stop. What should you do?",
        "options": [
          {
            "text": "Move away if safe and tell a trusted adult",
            "correct": true
          },
          {
            "text": "Keep it secret",
            "correct": false
          },
          {
            "text": "Assume you must accept it",
            "correct": false
          }
        ]
      },
      {
        "q": "A classmate steps away while you talk. What can you do?",
        "options": [
          {
            "text": "Give them more space",
            "correct": true
          },
          {
            "text": "Step closer again",
            "correct": false
          },
          {
            "text": "Tell them they cannot move",
            "correct": false
          }
        ]
      },
      {
        "q": "Which statement clearly expresses a boundary?",
        "options": [
          {
            "text": "Please stop; I do not like that",
            "correct": true
          },
          {
            "text": "You must guess what I want",
            "correct": false
          },
          {
            "text": "I cannot ask for space",
            "correct": false
          }
        ]
      },
      {
        "q": "A friend tells you about an unsafe situation. How can you help?",
        "options": [
          {
            "text": "Listen and help them tell a trusted adult",
            "correct": true
          },
          {
            "text": "Promise to hide it forever",
            "correct": false
          },
          {
            "text": "Blame them",
            "correct": false
          }
        ]
      },
      {
        "q": "Someone online says to keep a chat secret and send a photo. What is safest?",
        "options": [
          {
            "text": "Do not send it; tell a trusted adult",
            "correct": true
          },
          {
            "text": "Send the photo",
            "correct": false
          },
          {
            "text": "Keep chatting in secret",
            "correct": false
          }
        ]
      },
      {
        "q": "A friend agreed to play but changes their mind. What should you do?",
        "options": [
          {
            "text": "Respect their new choice",
            "correct": true
          },
          {
            "text": "Force them to continue",
            "correct": false
          },
          {
            "text": "Say they cannot change their mind",
            "correct": false
          }
        ]
      },
      {
        "q": "Which is a respectful way to use a friend’s belongings?",
        "options": [
          {
            "text": "Ask and accept their answer",
            "correct": true
          },
          {
            "text": "Take them without asking",
            "correct": false
          },
          {
            "text": "Keep them after being told no",
            "correct": false
          }
        ]
      },
      {
        "q": "If an adult does not listen when you ask for help, what should you do?",
        "options": [
          {
            "text": "Keep telling trusted adults until someone helps",
            "correct": true
          },
          {
            "text": "Stop asking for help",
            "correct": false
          },
          {
            "text": "Blame yourself",
            "correct": false
          }
        ]
      }
    ]
  }
};

      SUBJECT_QUIZ_BANK.road = {"1": [{"q": "What should you do before crossing a road?", "options": [{"text": "Stop, look both ways and listen", "correct": true}, {"text": "Run without looking", "correct": false}, {"text": "Look at a phone", "correct": false}]}, {"q": "Where should you cross when one is available?", "options": [{"text": "At a safe crossing", "correct": true}, {"text": "Between parked cars", "correct": false}, {"text": "Anywhere without looking", "correct": false}]}, {"q": "What should you wear on your head for a ride?", "options": [{"text": "A properly fitted helmet", "correct": true}, {"text": "A paper crown", "correct": false}, {"text": "A school bag", "correct": false}]}, {"q": "What should you do with a helmet strap?", "options": [{"text": "Fasten it under your chin", "correct": true}, {"text": "Leave it undone", "correct": false}, {"text": "Tie it to your bag", "correct": false}]}, {"q": "What should you do at a red pedestrian signal?", "options": [{"text": "Wait in a safe place", "correct": true}, {"text": "Run across", "correct": false}, {"text": "Close your eyes", "correct": false}]}, {"q": "A green pedestrian signal appears. What should you do?", "options": [{"text": "Check traffic before crossing", "correct": true}, {"text": "Run without looking", "correct": false}, {"text": "Look at a phone", "correct": false}]}, {"q": "A ball rolls onto the road. What is safer?", "options": [{"text": "Stop and ask an adult for help", "correct": true}, {"text": "Run after it", "correct": false}, {"text": "Follow it without looking", "correct": false}]}, {"q": "What should you do while crossing?", "options": [{"text": "Keep watching for traffic", "correct": true}, {"text": "Look at your phone", "correct": false}, {"text": "Close your eyes", "correct": false}]}], "2": [{"q": "What should you wear on your head for a ride?", "options": [{"text": "A properly fitted helmet", "correct": true}, {"text": "A paper crown", "correct": false}, {"text": "A school bag", "correct": false}]}, {"q": "What should you do with a helmet strap?", "options": [{"text": "Fasten it under your chin", "correct": true}, {"text": "Leave it undone", "correct": false}, {"text": "Tie it to your bag", "correct": false}]}, {"q": "What should you do at a red pedestrian signal?", "options": [{"text": "Wait in a safe place", "correct": true}, {"text": "Run across", "correct": false}, {"text": "Close your eyes", "correct": false}]}, {"q": "A green pedestrian signal appears. What should you do?", "options": [{"text": "Check traffic before crossing", "correct": true}, {"text": "Run without looking", "correct": false}, {"text": "Look at a phone", "correct": false}]}, {"q": "A ball rolls onto the road. What is safer?", "options": [{"text": "Stop and ask an adult for help", "correct": true}, {"text": "Run after it", "correct": false}, {"text": "Follow it without looking", "correct": false}]}, {"q": "What should you do while crossing?", "options": [{"text": "Keep watching for traffic", "correct": true}, {"text": "Look at your phone", "correct": false}, {"text": "Close your eyes", "correct": false}]}, {"q": "Why should a helmet fit snugly?", "options": [{"text": "To stay properly in place", "correct": true}, {"text": "To carry more books", "correct": false}, {"text": "To keep the straps loose", "correct": false}]}, {"q": "A vehicle blocks your view. What is safer?", "options": [{"text": "Ask an adult for help", "correct": true}, {"text": "Dash out between vehicles", "correct": false}, {"text": "Ignore the road", "correct": false}]}], "3": [{"q": "What should you do at a red pedestrian signal?", "options": [{"text": "Wait in a safe place", "correct": true}, {"text": "Run across", "correct": false}, {"text": "Close your eyes", "correct": false}]}, {"q": "A green pedestrian signal appears. What should you do?", "options": [{"text": "Check traffic before crossing", "correct": true}, {"text": "Run without looking", "correct": false}, {"text": "Look at a phone", "correct": false}]}, {"q": "A ball rolls onto the road. What is safer?", "options": [{"text": "Stop and ask an adult for help", "correct": true}, {"text": "Run after it", "correct": false}, {"text": "Follow it without looking", "correct": false}]}, {"q": "What should you do while crossing?", "options": [{"text": "Keep watching for traffic", "correct": true}, {"text": "Look at your phone", "correct": false}, {"text": "Close your eyes", "correct": false}]}, {"q": "Why should a helmet fit snugly?", "options": [{"text": "To stay properly in place", "correct": true}, {"text": "To carry more books", "correct": false}, {"text": "To keep the straps loose", "correct": false}]}, {"q": "A vehicle blocks your view. What is safer?", "options": [{"text": "Ask an adult for help", "correct": true}, {"text": "Dash out between vehicles", "correct": false}, {"text": "Ignore the road", "correct": false}]}, {"q": "Where is a safer place to wait?", "options": [{"text": "Back from the edge of the road", "correct": true}, {"text": "In a traffic lane", "correct": false}, {"text": "Behind a moving vehicle", "correct": false}]}, {"q": "When should you put on your helmet?", "options": [{"text": "Before the ride starts", "correct": true}, {"text": "Only when you arrive", "correct": false}, {"text": "Only for a photo", "correct": false}]}]};
      [1,2,3].forEach(level => { SUBJECT_QUIZ_BANK.hygiene[level][7] = {"q": "Which things help protect you from the sun?", "options": [{"text": "A hat, sunscreen and shade", "correct": true}, {"text": "Standing in direct sun all day", "correct": false}, {"text": "A toy and sweets", "correct": false}]}; });

      function shuffleArray(arr) {
        const copy = arr.slice();
        for (let i = copy.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          [copy[i], copy[j]] = [copy[j], copy[i]];
        }
        return copy;
      }

      let activeQuizSession = [];
      let quizIdx = 0;
      let selectedQuizOption = null;
      let quizFinished = false;
      let secQuizIdx = 0;
      let secQuizOption = null;
      let secQuizFinished = false;

      function ensureMixedQuizSession() {
        const lvl = normalizeLvl(state.currentLevel);
        if (!activeQuizSession.length) {
          const sectionBank = SUBJECT_QUIZ_BANK[state.activeSection] || SUBJECT_QUIZ_BANK.tech;
          const bank = sectionBank[lvl] || sectionBank[1];
          activeQuizSession = shuffleArray(bank).map(item => ({
            q: item.q,
            options: shuffleArray(item.options)
          }));
        }
        return activeQuizSession;
      }

      function renderQuizModule(stage) {
        const lvl = normalizeLvl(state.currentLevel);
        const meta = LEVEL_META[lvl];
        if (quizFinished) {
          renderCertificateView(stage, 'Digital Tech', meta, 'quiz');
          return;
        }

        const session = ensureMixedQuizSession();
        const q = session[quizIdx] || session[0];

        stage.innerHTML = `
          <div class="bg-white/95 rounded-[2rem] border-4 border-purple-400 shadow-toy-lg p-6 sm:p-9">
            <div class="flex flex-wrap items-center justify-between gap-4 mb-7">
              <div>
                <h2 class="font-title font-bold text-2xl sm:text-3xl text-purple-800">6. Quiz (${quizIdx + 1}/${session.length})</h2>
                <p class="text-sm font-bold text-slate-600 mt-1">Questions about Digital Tech!</p>
              </div>
              <button type="button" onclick="goHome()" class="btn-toy min-h-[48px] px-5 py-3 rounded-2xl bg-slate-100 border-2 border-slate-300 font-title font-bold text-sm">← Board</button>
            </div>

            <div class="bg-purple-50/80 border-2 border-purple-200 rounded-3xl p-6 sm:p-8 max-w-2xl mx-auto">
              <div class="text-xs font-title font-bold uppercase tracking-wider text-purple-700 mb-2">Question ${quizIdx + 1} of ${session.length}</div>
              <h3 class="font-title font-bold text-xl sm:text-2xl text-slate-900 mb-6">${q.q}</h3>

              <div class="space-y-3.5">
                ${q.options.map((opt, idx) => {
                  const picked = selectedQuizOption === idx;
                  const cls = !picked
                    ? 'bg-white border-slate-300 hover:border-purple-400'
                    : opt.correct
                    ? 'bg-emerald-50 border-emerald-500'
                    : 'bg-rose-50 border-rose-400';
                  return `
                    <button type="button" onclick="answerQuizOption(${idx})" class="btn-toy min-h-[58px] w-full p-4 rounded-2xl border-2 text-left font-title font-bold text-base sm:text-lg flex items-center justify-between ${cls}">
                      <span>${opt.text}</span>
                      ${picked ? `<span class="text-xl">${opt.correct ? '✓' : '✕'}</span>` : ''}
                    </button>
                  `;
                }).join('')}
              </div>
            </div>
          </div>
        `;
      }

      function renderSectionQuizModule(stage, quizId, sectionLabel, borderClass, titleColor) {
        const lvl = normalizeLvl(state.currentLevel);
        const meta = LEVEL_META[lvl];
        if (secQuizFinished) {
          renderCertificateView(stage, sectionLabel, meta, quizId);
          return;
        }

        const session = ensureMixedQuizSession();
        const q = session[secQuizIdx] || session[0];

        stage.innerHTML = `
          <div class="bg-white/95 rounded-[2rem] border-4 ${borderClass} shadow-toy-lg p-6 sm:p-9">
            <div class="flex flex-wrap items-center justify-between gap-4 mb-7">
              <div>
                <h2 class="font-title font-bold text-2xl sm:text-3xl ${titleColor}">Quiz (${secQuizIdx + 1}/${session.length})</h2>
                <p class="text-sm font-bold text-slate-600 mt-1">Questions about ${sectionLabel}!</p>
              </div>
              <button type="button" onclick="goHome()" class="btn-toy min-h-[48px] px-5 py-3 rounded-2xl bg-slate-100 border-2 border-slate-300 font-title font-bold text-sm">← Board</button>
            </div>

            <div class="bg-slate-50 border-2 border-slate-200 rounded-3xl p-6 sm:p-8 max-w-2xl mx-auto">
              <div class="text-xs font-title font-bold uppercase tracking-wider text-slate-600 mb-2">Question ${secQuizIdx + 1} of ${session.length}</div>
              <h3 class="font-title font-bold text-xl sm:text-2xl text-slate-900 mb-6">${q.q}</h3>

              <div class="space-y-3.5">
                ${q.options.map((opt, idx) => {
                  const picked = secQuizOption === idx;
                  const cls = !picked
                    ? 'bg-white border-slate-300 hover:border-slate-500'
                    : opt.correct
                    ? 'bg-emerald-50 border-emerald-500'
                    : 'bg-rose-50 border-rose-400';
                  return `
                    <button type="button" onclick="answerSectionQuiz('${quizId}', ${idx})" class="btn-toy min-h-[58px] w-full p-4 rounded-2xl border-2 text-left font-title font-bold text-base sm:text-lg flex items-center justify-between ${cls}">
                      <span>${opt.text}</span>
                      ${picked ? `<span class="text-xl">${opt.correct ? '✓' : '✕'}</span>` : ''}
                    </button>
                  `;
                }).join('')}
              </div>
            </div>
          </div>
        `;
      }

      function renderCertificateView(stage, sectionLabel, meta, quizId) {
        const cards = getCurrentCards();
        const doneCount = getCompleted().length;
        const safeName = (state.studentName || 'Handa Star Student').replace(/</g, '&lt;').replace(/>/g, '&gt;');
        const todayStr = new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });

        stage.innerHTML = `
          <div class="bg-white/95 rounded-[2rem] border-4 border-amber-400 shadow-toy-lg p-6 sm:p-10 text-center">
            <div class="no-print flex justify-between items-center mb-6">
              <button type="button" onclick="goHome()" class="btn-toy min-h-[48px] px-5 py-3 rounded-2xl bg-slate-100 border-2 border-slate-300 font-title font-bold text-sm">← Board</button>
              <button type="button" onclick="window.print()" class="btn-toy min-h-[48px] px-6 py-3 rounded-2xl bg-blue-600 hover:bg-blue-500 border-2 border-blue-800 text-white font-title font-bold text-sm">🖨️ Print Certificate</button>
            </div>

            <div class="max-w-2xl mx-auto bg-gradient-to-br from-amber-50 via-white to-sky-50 border-4 border-amber-400 rounded-[2rem] p-8 sm:p-10 shadow-lg">
              <div class="text-5xl mb-2">🎓🏆⭐</div>
              <p class="font-title font-bold text-xs uppercase tracking-widest text-amber-700">Handa Academy • Official Discovery Certificate</p>
              <h2 class="font-title font-bold text-3xl sm:text-4xl text-blue-800 mt-1 mb-5">Certificate of Achievement</h2>

              <div class="no-print mb-5 max-w-md mx-auto">
                <label class="block text-xs font-title font-bold text-slate-600 mb-1.5">Student Name on Certificate:</label>
                <input type="text" value="${safeName}" oninput="updateStudentName(this.value)" placeholder="Enter student name..." class="w-full min-h-[46px] px-4 rounded-xl border-2 border-amber-300 font-title font-bold text-center text-base bg-white" />
              </div>

              <p class="text-sm font-bold text-slate-600">This award is proudly presented to</p>
              <div class="font-title font-bold text-2xl sm:text-3xl text-slate-900 my-2 py-2 border-b-2 border-amber-300 max-w-md mx-auto">${safeName}</div>
              <p class="text-sm sm:text-base font-bold text-slate-700 mt-3">
                for completing the <span class="text-blue-700">${meta.label}</span> Quiz in <span class="text-emerald-700">${sectionLabel}</span> (${doneCount}/${cards.length} stars earned).
              </p>

              <div class="mt-7 pt-5 border-t border-amber-200 flex flex-wrap items-center justify-between gap-4 text-xs font-bold text-slate-600">
                <div>Date: <span class="text-slate-900">${todayStr}</span></div>
                <div>Handa Academy • Created by <span class="text-blue-700">Avin Shaju</span>, Curtin University</div>
              </div>
            </div>

            <div class="no-print mt-7 flex flex-wrap justify-center gap-4">
              <button type="button" onclick="retakeQuiz('${quizId}')" class="btn-toy min-h-[48px] px-6 py-3 rounded-2xl bg-amber-100 border-2 border-amber-400 text-amber-950 font-title font-bold text-sm">🔄 Retake Quiz</button>
              <button type="button" onclick="goHome()" class="btn-toy min-h-[48px] px-7 py-3 rounded-2xl bg-emerald-600 border-2 border-emerald-800 text-white font-title font-bold text-sm">Back to Board →</button>
            </div>
          </div>
        `;
      }

      function answerQuizOption(idx) {
        if (selectedQuizOption !== null) return;
        selectedQuizOption = idx;
        const session = ensureMixedQuizSession();
        const q = session[quizIdx];
        const opt = q?.options?.[idx];
        renderActiveStage();
        if (opt && opt.correct) {
          playSound('pop'); triggerKiriReaction('good');
          setTimeout(() => {
            selectedQuizOption = null;
            if (quizIdx + 1 < session.length) { quizIdx++; renderActiveStage(); }
            else { quizFinished = true; completeIsland('quiz'); renderActiveStage(); }
          }, 550);
        } else {
          playSound('boing'); triggerKiriReaction('bad');
          showToast('Not quite—try another choice!');
          setTimeout(() => { selectedQuizOption = null; renderActiveStage(); }, 550);
        }
      }

      function answerSectionQuiz(quizId, idx) {
        if (secQuizOption !== null) return;
        secQuizOption = idx;
        const session = ensureMixedQuizSession();
        const q = session[secQuizIdx];
        const opt = q?.options?.[idx];
        renderActiveStage();
        if (opt && opt.correct) {
          playSound('pop'); triggerKiriReaction('good');
          setTimeout(() => {
            secQuizOption = null;
            if (secQuizIdx + 1 < session.length) { secQuizIdx++; renderActiveStage(); }
            else { secQuizFinished = true; completeIsland(quizId); renderActiveStage(); }
          }, 550);
        } else {
          playSound('boing'); triggerKiriReaction('bad');
          showToast('Not quite—try another choice!');
          setTimeout(() => { secQuizOption = null; renderActiveStage(); }, 550);
        }
      }

      function updateStudentName(val) { state.studentName = val; saveState(); }
      function retakeQuiz(quizId) {
        playSound('click');
        activeQuizSession = [];
        if (quizId === 'quiz') { quizIdx = 0; selectedQuizOption = null; quizFinished = false; }
        else { secQuizIdx = 0; secQuizOption = null; secQuizFinished = false; }
        ensureMixedQuizSession();
        renderActiveStage();
      }

      /* ======================================================================
         17. STAGE ROUTER & TROPHY / RESET CONTROLS
         ====================================================================== */
      // Bilingual lesson content and teacher-edited overrides.
      const LESSONS={"parts":{"en":"Computer parts","kh":"ផ្នែកកុំព្យូទ័រ","pairs":[["Monitor","Shows pictures and words","អេក្រង់","បង្ហាញរូបភាព និងពាក្យ"],["Keyboard","Lets us type","ក្តារចុច","អនុញ្ញាតឱ្យយើងវាយអក្សរ"],["Mouse","Moves the pointer","កណ្ដុរ","ផ្លាស់ទីព្រួញនៅលើអេក្រង់"],["Printer","Makes a paper copy","ម៉ាស៊ីនបោះពុម្ព","បោះពុម្ពឯកសារលើក្រដាស"],["Computer","Processes information","កុំព្យូទ័រ","ដំណើរការព័ត៌មាន"],["Speakers","Play sound","ឧបករណ៍បំពងសំឡេង","បញ្ចេញសំឡេង"],["Microphone","Records our voice","មីក្រូហ្វូន","ថតសំឡេងរបស់យើង"],["Camera","Captures images","កាមេរ៉ា","ថតរូបភាព"],["Headphones","Let us listen privately","កាស","អនុញ្ញាតឱ្យស្តាប់ដោយផ្ទាល់ខ្លួន"],["Power button","Turns a device on or off","ប៊ូតុងថាមពល","បើក ឬបិទឧបករណ៍"]]},"mouse":{"en":"Using a mouse","kh":"ការប្រើកណ្ដុរ","pairs":[["Pointer","Shows where the mouse is pointing","ព្រួញ","បង្ហាញទីតាំងកណ្ដុរលើអេក្រង់"],["Move","Slide the mouse gently","ផ្លាស់ទី","រំកិលកណ្ដុរថ្នមៗ"],["Click","Press the button once","ចុច","ចុចប៊ូតុងម្តង"],["Double-click","Press twice quickly","ចុចពីរដង","ចុចពីរដងយ៉ាងលឿន"],["Drag","Hold the button while moving","អូស","សង្កត់ប៊ូតុងពេលផ្លាស់ទី"],["Drop","Release the button to place an item","លែង","លែងប៊ូតុងដើម្បីដាក់វត្ថុ"],["Scroll","Move up or down a page","រមូរ","ផ្លាស់ទីទំព័រឡើង ឬចុះ"],["Left button","Often selects an item","ប៊ូតុងឆ្វេង","ជាញឹកញាប់ប្រើសម្រាប់ជ្រើសរើស"],["Right button","Can open a menu","ប៊ូតុងស្តាំ","អាចបើកម៉ឺនុយ"],["Mouse mat","Gives the mouse a smooth surface","ទ្រនាប់កណ្ដុរ","ផ្តល់ផ្ទៃរលោងសម្រាប់កណ្ដុរ"]]},"printer":{"en":"Printing","kh":"ការបោះពុម្ព","pairs":[["Printer","Makes a paper copy","ម៉ាស៊ីនបោះពុម្ព","បោះពុម្ពឯកសារលើក្រដាស"],["Paper","Holds the printed words or pictures","ក្រដាស","ផ្ទុកអក្សរ ឬរូបភាពដែលបោះពុម្ព"],["Ink","Adds colour to a printout","ទឹកថ្នាំ","បន្ថែមពណ៌លើក្រដាស"],["Preview","Shows a page before printing","មើលជាមុន","បង្ហាញទំព័រមុនបោះពុម្ព"],["Copies","How many printouts to make","ចំនួនច្បាប់","ចំនួនឯកសារដែលត្រូវបោះពុម្ព"],["Colour","Prints with colours","ពណ៌","បោះពុម្ពជាពណ៌"],["Black and white","Prints without colour","ស និងខ្មៅ","បោះពុម្ពដោយគ្មានពណ៌ផ្សេង"],["Print button","Starts the print job","ប៊ូតុងបោះពុម្ព","ចាប់ផ្តើមការបោះពុម្ព"],["Paper tray","Holds paper for printing","ថាសក្រដាស","ដាក់ក្រដាសសម្រាប់បោះពុម្ព"],["Ask a teacher","Get help with a printer problem","សួរគ្រូ","សុំជំនួយពេលមានបញ្ហាម៉ាស៊ីន"]]},"safety":{"en":"Computer safety","kh":"សុវត្ថិភាពកុំព្យូទ័រ","pairs":[["Posture","Sit comfortably upright","របៀបអង្គុយ","អង្គុយត្រង់ប្រកបដោយផាសុកភាព"],["Screen break","Rest your eyes regularly","សម្រាកពីអេក្រង់","សម្រាកភ្នែកជាប្រចាំ"],["Clean hands","Help keep devices clean","ដៃស្អាត","ជួយរក្សាឧបករណ៍ឱ្យស្អាត"],["Drinks","Keep away from electronics","ភេសជ្ជៈ","ទុកឱ្យឆ្ងាយពីឧបករណ៍អេឡិចត្រូនិក"],["Password","Keep it private","ពាក្យសម្ងាត់","រក្សាទុកជាសម្ងាត់"],["Unknown link","Ask an adult before opening","តំណមិនស្គាល់","សួរមនុស្សធំមុនបើក"],["Personal information","Do not share it with strangers","ព័ត៌មានផ្ទាល់ខ្លួន","កុំចែករំលែកជាមួយមនុស្សមិនស្គាល់"],["Kind message","Use respectful words online","សារមានសុជីវធម៌","ប្រើពាក្យគួរសមតាមអ៊ីនធឺណិត"],["Damaged cable","Tell a teacher","ខ្សែខូច","ប្រាប់គ្រូ"],["Log out","Leave a shared account safely","ចាកចេញពីគណនី","ចាកចេញពីគណនីដែលប្រើរួមដោយសុវត្ថិភាព"]]},"keyboard":{"en":"Keyboard skills","kh":"ជំនាញប្រើក្តារចុច","pairs":[["Space bar","Makes a space","គ្រាប់ចុចដកឃ្លា","បង្កើតចន្លោះរវាងពាក្យ"],["Enter","Starts a new line","គ្រាប់ចុចបញ្ចូល","ចាប់ផ្តើមបន្ទាត់ថ្មី"],["Backspace","Removes the previous character","គ្រាប់ចុចលុបថយក្រោយ","លុបតួអក្សរខាងមុខទស្សន៍ទ្រនិច"],["Shift","Helps type a capital letter","គ្រាប់ចុចប្ដូរ","ជួយវាយអក្សរធំ"],["Letters","Make words","អក្សរ","បង្កើតជាពាក្យ"],["Numbers","Type quantities","លេខ","ប្រើសម្រាប់សរសេរចំនួន"],["Full stop","Marks the end of a sentence","សញ្ញាចុច","សម្គាល់ចុងប្រយោគ"],["Comma","Separates parts of a sentence","សញ្ញាក្បៀស","បំបែកផ្នែកនៃប្រយោគ"],["Arrow keys","Move the cursor","គ្រាប់ចុចព្រួញ","ផ្លាស់ទីទស្សន៍ទ្រនិច"],["Caps Lock","Turns capitals on or off","គ្រាប់ចុចអក្សរធំ","បើក ឬបិទការវាយអក្សរធំ"]]},"h_wash":{"en":"Handwashing","kh":"ការលាងដៃ","pairs":[["Soap","Helps remove germs","សាប៊ូ","ជួយកម្ចាត់មេរោគ"],["Water","Rinses hands","ទឹក","ជម្រះដៃ"],["Twenty seconds","A good time to scrub","ម្ភៃវិនាទី","រយៈពេលសមស្របសម្រាប់ត្រដុសដៃ"],["Before eating","Wash hands before a meal","មុនពេលញ៉ាំអាហារ","លាងដៃមុនញ៉ាំអាហារ"],["After the toilet","Wash hands after using the toilet","បន្ទាប់ពីប្រើបង្គន់","លាងដៃបន្ទាប់ពីប្រើបង្គន់"],["Palms","Rub the insides of both hands","បាតដៃ","ត្រដុសបាតដៃទាំងពីរ"],["Backs of hands","Clean both sides of the hands","ខ្នងដៃ","សម្អាតខ្នងដៃទាំងសងខាង"],["Between fingers","Rub between all fingers","ចន្លោះម្រាមដៃ","ត្រដុសចន្លោះម្រាមដៃទាំងអស់"],["Rinse","Wash the soap away","ជម្រះ","លាងសាប៊ូចេញ"],["Dry hands","Use a clean towel or air","ជូតដៃឱ្យស្ងួត","ប្រើកន្សែងស្អាត ឬខ្យល់"]]},"h_teeth":{"en":"Caring for teeth","kh":"ការថែរក្សាធ្មេញ","pairs":[["Toothbrush","Used to clean teeth","ច្រាសដុសធ្មេញ","ប្រើសម្រាប់សម្អាតធ្មេញ"],["Twice a day","Brush morning and night","ពីរដងក្នុងមួយថ្ងៃ","ដុសធ្មេញព្រឹក និងយប់"],["Fluoride toothpaste","Helps protect teeth","ថ្នាំដុសធ្មេញមានហ្វ្លុយអូរីត","ជួយការពារធ្មេញ"],["Water","A tooth-friendly drink","ទឹក","ភេសជ្ជៈល្អសម្រាប់ធ្មេញ"],["Gentle brushing","Cleans teeth and gums carefully","ដុសថ្នមៗ","សម្អាតធ្មេញ និងអញ្ចាញដោយប្រុងប្រយ័ត្ន"],["Gums","The soft tissue around teeth","អញ្ចាញធ្មេញ","ជាលិកាទន់ជុំវិញធ្មេញ"],["Brush at night","Clean teeth before bed","ដុសធ្មេញពេលយប់","សម្អាតធ្មេញមុនចូលគេង"],["Clean toothbrush","Rinse it after use","ច្រាសស្អាត","លាងច្រាសបន្ទាប់ពីប្រើ"],["Dentist","Helps care for teeth","ទន្តពេទ្យ","ជួយថែរក្សាធ្មេញ"],["Sugary drinks","Have them less often","ភេសជ្ជៈផ្អែម","កុំផឹកញឹកញាប់ពេក"]]},"h_cough":{"en":"Coughs and sneezes","kh":"ការក្អក និងកណ្ដាស់","pairs":[["Bent elbow","Cover a cough or sneeze","កែងដៃបត់","ខ្ទប់ពេលក្អក ឬកណ្ដាស់"],["Tissue","Cover a cough and throw it away","ក្រដាសជូតមាត់","ខ្ទប់ពេលក្អក ហើយបោះចោល"],["Wash hands","Clean hands after using a tissue","លាងដៃ","លាងដៃបន្ទាប់ពីប្រើក្រដាស"],["Trusted adult","Tell them if you feel unwell","មនុស្សធំដែលទុកចិត្ត","ប្រាប់គាត់ពេលមានអារម្មណ៍មិនស្រួល"],["Fresh air","Helps air move around a room","ខ្យល់បរិសុទ្ធ","ជួយឱ្យខ្យល់ចេញចូលបន្ទប់"],["Bin","Put used tissues here","ធុងសំរាម","ដាក់ក្រដាសប្រើរួចនៅទីនេះ"],["Rest","Helps when feeling unwell","សម្រាក","ជួយនៅពេលមានអារម្មណ៍មិនស្រួល"],["Own bottle","Use your own drinking bottle","ដបទឹកផ្ទាល់ខ្លួន","ប្រើដបទឹកផ្ទាល់ខ្លួន"],["Space","Give a sick friend room","ចន្លោះ","ទុកចន្លោះឱ្យមិត្តដែលឈឺ"],["Kindness","Help a classmate find an adult","ចិត្តល្អ","ជួយមិត្តរកមនុស្សធំ"]]},"h_fuel":{"en":"Food and water","kh":"អាហារ និងទឹក","pairs":[["Safe water","Helps keep us hydrated","ទឹកស្អាតសម្រាប់ផឹក","ជួយរក្សាជាតិទឹកក្នុងខ្លួន"],["Fruit","Provides nutrients","ផ្លែឈើ","ផ្តល់សារធាតុចិញ្ចឹម"],["Vegetables","Add variety to meals","បន្លែ","បន្ថែមភាពចម្រុះដល់អាហារ"],["Rice","Can provide energy","អង្ករ ឬបាយ","អាចផ្តល់ថាមពល"],["Eggs","Provide protein","ស៊ុត","ផ្តល់ប្រូតេអ៊ីន"],["Clean hands","Wash before eating","ដៃស្អាត","លាងដៃមុនញ៉ាំអាហារ"],["Clean utensils","Help keep food clean","ឧបករណ៍ញ៉ាំស្អាត","ជួយរក្សាអាហារឱ្យស្អាត"],["Variety","Choose different foods","ភាពចម្រុះ","ជ្រើសរើសអាហារផ្សេងៗគ្នា"],["Breakfast","A meal eaten in the morning","អាហារពេលព្រឹក","អាហារដែលញ៉ាំនៅពេលព្រឹក"],["Thirst","A reminder to drink water","ស្រេកទឹក","ជាសញ្ញារំលឹកឱ្យផឹកទឹក"]]},"h_mosquito":{"en":"Mosquito prevention","kh":"ការការពារមូស","pairs":[["Standing water","A place mosquitoes can breed","ទឹកដក់","កន្លែងដែលមូសអាចបង្កាត់ពូជ"],["Empty containers","Remove collected water","ធុងទទេ","ចាក់ទឹកដែលដក់ចេញ"],["Covered water","Helps prevent mosquito breeding","ទឹកគ្របជិត","ជួយការពារមូសបង្កាត់ពូជ"],["Trusted adult","Ask for help with heavy containers","មនុស្សធំដែលទុកចិត្ត","សុំជំនួយជាមួយធុងធ្ងន់"],["Mosquito net","Can help prevent bites","មុង","អាចជួយការពារមូសខាំ"],["Long sleeves","Can cover skin","អាវដៃវែង","អាចគ្របស្បែក"],["Clean yard","Remove rubbish that collects water","ទីធ្លាស្អាត","យកសំរាមដែលអាចដក់ទឹកចេញ"],["Flowerpot","Check for collected water","ផើងផ្កា","ពិនិត្យមើលទឹកដក់"],["Weekly check","Look for standing water regularly","ពិនិត្យរៀងរាល់សប្ដាហ៍","រកមើលទឹកដក់ជាប្រចាំ"],["Tell an adult","Ask for help if feeling sick","ប្រាប់មនុស្សធំ","សុំជំនួយបើមានអារម្មណ៍ឈឺ"]]},"h_sun":{"en":"Sun safety","kh":"សុវត្ថិភាពពេលថ្ងៃក្តៅ","pairs":[["Shade","A place away from direct sun","ម្លប់","កន្លែងដែលមិនត្រូវពន្លឺថ្ងៃផ្ទាល់"],["Hat","Helps protect face and head","មួក","ជួយការពារមុខ និងក្បាល"],["Sunscreen","Helps protect exposed skin","ឡេការពារកម្តៅថ្ងៃ","ជួយការពារស្បែកដែលប៉ះពន្លឺថ្ងៃ"],["Water","Drink when thirsty","ទឹក","ផឹកនៅពេលស្រេក"],["Long sleeves","Help cover skin","អាវដៃវែង","ជួយគ្របស្បែក"],["Rest","Take a break from the heat","សម្រាក","សម្រាកពីកម្តៅ"],["Sunburn","Skin damaged by too much sun","រលាកស្បែកដោយថ្ងៃ","ស្បែកខូចដោយពន្លឺថ្ងៃខ្លាំងពេក"],["Teacher","Tell them if you feel dizzy","គ្រូ","ប្រាប់គាត់បើមានអារម្មណ៍វិលមុខ"],["Morning","A time to plan outdoor play","ពេលព្រឹក","ជាពេលសម្រាប់រៀបចំលេងក្រៅ"],["Sun protection","Use shade and clothing together","ការពារពន្លឺថ្ងៃ","ប្រើម្លប់ និងសម្លៀកបំពាក់រួមគ្នា"]]},"b_bubble":{"en":"Personal space","kh":"លំហផ្ទាល់ខ្លួន","pairs":[["Personal space","The space around a person","លំហផ្ទាល់ខ្លួន","ចន្លោះជុំវិញមនុស្សម្នាក់"],["Step back","Give someone more space","ថយក្រោយ","ទុកចន្លោះឱ្យអ្នកដទៃបន្ថែម"],["Ask","Check what feels comfortable","សួរ","សួរថាតើគេមានអារម្មណ៍ស្រួលឬទេ"],["Listen","Notice how someone responds","ស្តាប់","សង្កេតមើលការឆ្លើយតប"],["Respect","Accept another person’s boundary","គោរព","ទទួលយកព្រំដែនរបស់អ្នកដទៃ"],["Own belongings","Ask before borrowing","របស់ផ្ទាល់ខ្លួន","សួរមុនខ្ចី"],["Body language","Notice if a friend moves away","កាយវិការ","សង្កេតបើមិត្តដើរចេញ"],["Different needs","People may need different space","តម្រូវការខុសគ្នា","មនុស្សម្នាក់ៗអាចត្រូវការចន្លោះខុសគ្នា"],["Privacy","Give others time alone when needed","ភាពឯកជន","ទុកពេលឯកជនឱ្យអ្នកដទៃនៅពេលត្រូវការ"],["Kind words","Speak politely about boundaries","ពាក្យសមរម្យ","និយាយគួរសមអំពីព្រំដែន"]]},"b_consent":{"en":"Permission and choice","kh":"ការសុំអនុញ្ញាត និងជម្រើស","pairs":[["Ask first","Check before a hug or touch","សួរជាមុន","សុំអនុញ្ញាតមុនឱប ឬប៉ះ"],["No","Stop and respect the answer","ទេ","ឈប់ ហើយគោរពចម្លើយ"],["Yes","A person can agree freely","បាទ ឬចាស","មនុស្សអាចយល់ព្រមដោយសេរី"],["Change of mind","Someone may decide to stop","ប្តូរចិត្ត","មនុស្សអាចសម្រេចចិត្តឈប់"],["Choice","Everyone can decide about their body","ជម្រើស","មនុស្សគ្រប់រូបអាចសម្រេចអំពីខ្លួន"],["Listen carefully","Pay attention to the answer","ស្តាប់ដោយយកចិត្តទុកដាក់","យកចិត្តទុកដាក់ចំពោះចម្លើយ"],["High-five","Ask before touching a hand","ទះដៃគ្នា","សួរមុនប៉ះដៃអ្នកដទៃ"],["Borrowing","Ask before using another person’s things","ការខ្ចី","សួរមុនប្រើរបស់អ្នកដទៃ"],["Stop","Do not continue after a refusal","ឈប់","កុំបន្តបន្ទាប់ពីគេបដិសេធ"],["Alternative","Offer a wave instead of a hug","ជម្រើសផ្សេង","គ្រវីដៃជំនួសការឱប"]]},"b_redflags":{"en":"Safe and unsafe secrets","kh":"អាថ៌កំបាំងមានសុវត្ថិភាព និងមិនមានសុវត្ថិភាព","pairs":[["Unsafe secret","Tell a trusted adult","អាថ៌កំបាំងមិនមានសុវត្ថិភាព","ប្រាប់មនុស្សធំដែលទុកចិត្ត"],["Password","Keep it private","ពាក្យសម្ងាត់","រក្សាទុកជាសម្ងាត់"],["Surprise","Something happy that will be shared soon","ការភ្ញាក់ផ្អើល","រឿងសប្បាយដែលនឹងប្រាប់ឆាប់ៗ"],["Uncomfortable message","Stop and tell a trusted adult","សារដែលធ្វើឱ្យមិនស្រួល","ឈប់ ហើយប្រាប់មនុស្សធំដែលទុកចិត្ត"],["Address","Do not share with strangers","អាសយដ្ឋាន","កុំចែករំលែកទៅមនុស្សមិនស្គាល់"],["Threat","Seek help from an adult immediately","ការគំរាមកំហែង","សុំជំនួយពីមនុស្សធំភ្លាមៗ"],["Online stranger","Ask an adult before responding","មនុស្សមិនស្គាល់តាមអ៊ីនធឺណិត","សួរមនុស្សធំមុនឆ្លើយតប"],["Worried feeling","It is okay to ask for help","អារម្មណ៍ព្រួយបារម្ភ","អ្នកអាចសុំជំនួយបាន"],["Private photo","Ask a trusted adult for help","រូបភាពឯកជន","សុំជំនួយពីមនុស្សធំដែលទុកចិត្ត"],["Keep telling","Try another adult if needed","បន្តប្រាប់","ប្រាប់មនុស្សធំម្នាក់ទៀតបើចាំបាច់"]]},"b_helpers":{"en":"Trusted helpers","kh":"អ្នកជួយដែលទុកចិត្ត","pairs":[["Trusted adult","Someone who listens and helps","មនុស្សធំដែលទុកចិត្ត","អ្នកដែលស្តាប់ និងជួយ"],["Teacher","A person at school who can help","គ្រូ","មនុស្សនៅសាលាដែលអាចជួយ"],["Speak up","Tell someone if you feel unsafe","និយាយប្រាប់","ប្រាប់នរណាម្នាក់បើមានអារម្មណ៍មិនសុវត្ថិភាព"],["Keep telling","Try another adult if you do not get help","បន្តប្រាប់","សាកប្រាប់មនុស្សធំម្នាក់ទៀតបើមិនទទួលជំនួយ"],["Support a friend","Listen and find a trusted adult","ជួយមិត្ត","ស្តាប់ ហើយរកមនុស្សធំដែលទុកចិត្ត"],["Family member","May be a trusted helper","សមាជិកគ្រួសារ","អាចជាអ្នកជួយដែលទុកចិត្ត"],["School helper","Can help find support at school","អ្នកជួយនៅសាលា","អាចជួយរកជំនួយនៅសាលា"],["Private talk","Ask to speak somewhere safe","និយាយជាលក្ខណៈឯកជន","សុំនិយាយនៅកន្លែងមានសុវត្ថិភាព"],["Listen","Give a friend time to speak","ស្តាប់","ទុកពេលឱ្យមិត្តនិយាយ"],["Emergency","Find an adult immediately","ករណីបន្ទាន់","រកមនុស្សធំភ្លាមៗ"]]},"b_touch":{"en":"Body safety and choice","kh":"សុវត្ថិភាពរាងកាយ និងជម្រើស","pairs":[["Your body","Belongs to you","រាងកាយរបស់អ្នក","ជារបស់អ្នក"],["Unwanted touch","Say no or move away when possible","ការប៉ះដែលមិនចង់បាន","និយាយថាទេ ឬដើរចេញបើអាច"],["Trusted adult","Tell someone who can help","មនុស្សធំដែលទុកចិត្ត","ប្រាប់អ្នកដែលអាចជួយ"],["Private parts","Parts covered by underwear","ផ្នែកឯកជន","ផ្នែកដែលខោទ្រនាប់គ្រប"],["Keep telling","Tell another adult if not helped","បន្តប្រាប់","ប្រាប់មនុស្សធំម្នាក់ទៀតបើមិនទទួលជំនួយ"],["Permission","Ask before touching someone","ការអនុញ្ញាត","សួរមុនប៉ះអ្នកដទៃ"],["Medical care","A trusted adult can explain what is happening","ការថែទាំសុខភាព","មនុស្សធំដែលទុកចិត្តអាចពន្យល់អ្វីកំពុងកើតឡើង"],["Feelings","Tell someone if you feel uncomfortable","អារម្មណ៍","ប្រាប់នរណាម្នាក់បើមានអារម្មណ៍មិនស្រួល"],["Not your fault","Unwanted touch is not your fault","មិនមែនជាកំហុសរបស់អ្នក","ការប៉ះដែលមិនចង់បានមិនមែនជាកំហុសរបស់អ្នក"],["Support","You deserve to be heard and helped","ការគាំទ្រ","អ្នកសមនឹងទទួលបានការស្តាប់ និងជំនួយ"]]},"r_cross":{"en":"Crossing the road","kh":"ការឆ្លងផ្លូវ","pairs":[["Stop","Wait before crossing","ឈប់","រង់ចាំមុនឆ្លងផ្លូវ"],["Look","Check both directions for traffic","មើល","មើលយានយន្តទាំងសងខាង"],["Listen","Listen for approaching vehicles","ស្តាប់","ស្តាប់សំឡេងយានយន្តដែលជិតមក"],["Safe crossing","Use a crossing where available","កន្លែងឆ្លងមានសុវត្ថិភាព","ប្រើកន្លែងឆ្លងផ្លូវនៅពេលមាន"],["Trusted adult","Ask for help when needed","មនុស្សធំដែលទុកចិត្ត","សុំជំនួយនៅពេលត្រូវការ"],["Footpath","Walk away from moving traffic","ចិញ្ចើមផ្លូវ","ដើរឱ្យឆ្ងាយពីយានយន្ត"],["Kerb","Stop before stepping onto the road","គែមផ្លូវ","ឈប់មុនដើរចូលផ្លូវ"],["Parked cars","Avoid crossing where they block your view","ឡានចត","ជៀសវាងឆ្លងកន្លែងដែលបាំងទិដ្ឋភាព"],["Walk","Cross carefully without running","ដើរ","ឆ្លងដោយប្រុងប្រយ័ត្ន កុំរត់"],["Keep looking","Watch for traffic while crossing","បន្តមើល","មើលយានយន្តពេលកំពុងឆ្លង"]]},"r_helmet":{"en":"Safer cycling","kh":"ការជិះកង់ឱ្យមានសុវត្ថិភាព","pairs":[["Helmet","Helps protect your head","មួកសុវត្ថិភាព","ជួយការពារក្បាល"],["Strap","Fasten securely under your chin","ខ្សែមួក","រឹតឱ្យជាប់ក្រោមចង្កា"],["Fit","Helmet should fit snugly","ទំហំសម","មួកគួរសមនឹងក្បាល"],["Brakes","Check that they work","ហ្វ្រាំង","ពិនិត្យថាដំណើរការល្អ"],["Tyres","Check before riding","សំបកកង់","ពិនិត្យមុនជិះ"],["Adult","Ask for help checking your helmet","មនុស្សធំ","សុំជំនួយពិនិត្យមួក"],["Traffic","Look out for moving vehicles","ចរាចរណ៍","ប្រុងប្រយ័ត្នយានយន្តកំពុងបើក"],["Both hands","Hold the handlebars","ដៃទាំងពីរ","កាន់ដៃចង្កូត"],["Safe place","Practise away from traffic","កន្លែងសុវត្ថិភាព","ហាត់នៅឆ្ងាយពីចរាចរណ៍"],["Shoes","Wear shoes that stay on your feet","ស្បែកជើង","ពាក់ស្បែកជើងដែលជាប់នឹងជើង"]]},"r_signs":{"en":"Road signs and signals","kh":"ស្លាក និងភ្លើងចរាចរណ៍","pairs":[["Red light","Stop and wait","ភ្លើងក្រហម","ឈប់ ហើយរង់ចាំ"],["Green light","Traffic may go when safe","ភ្លើងបៃតង","យានយន្តអាចទៅពេលមានសុវត្ថិភាព"],["Pedestrian crossing","A place to cross the road","កន្លែងអ្នកថ្មើរជើងឆ្លងផ្លូវ","កន្លែងសម្រាប់ឆ្លងផ្លូវ"],["Road signs","Give road users information","ស្លាកសញ្ញាផ្លូវ","ផ្តល់ព័ត៌មានដល់អ្នកប្រើផ្លូវ"],["Look and listen","Check traffic before crossing","មើល និងស្តាប់","ពិនិត្យចរាចរណ៍មុនឆ្លង"],["Yellow light","A signal that the light is changing","ភ្លើងលឿង","សញ្ញាថាភ្លើងកំពុងផ្លាស់ប្តូរ"],["Stop sign","Drivers must stop","ស្លាកឈប់","អ្នកបើកបរត្រូវឈប់"],["Footpath","A place for people to walk","ចិញ្ចើមផ្លូវ","កន្លែងសម្រាប់មនុស្សដើរ"],["Crossing guard","A person who may help people cross","អ្នកជួយឆ្លងផ្លូវ","អ្នកដែលអាចជួយមនុស្សឆ្លងផ្លូវ"],["Traffic lights","Signals that help control traffic","ភ្លើងចរាចរណ៍","សញ្ញាជួយគ្រប់គ្រងចរាចរណ៍"]]}};
      const LEVEL_ADDITIONS={"parts":[["Input device","Sends information to a computer","ឧបករណ៍បញ្ចូល","បញ្ជូនព័ត៌មានទៅកុំព្យូទ័រ"],["Output device","Shows or plays computer information","ឧបករណ៍បញ្ចេញ","បង្ហាញ ឬបញ្ចេញព័ត៌មានពីកុំព្យូទ័រ"],["Screen","The display on a monitor","ផ្ទៃអេក្រង់","ផ្ទៃបង្ហាញលើម៉ូនីទ័រ"],["USB port","A socket for connecting devices","រន្ធ USB","រន្ធសម្រាប់ភ្ជាប់ឧបករណ៍"],["Storage","Keeps files for later","កន្លែងផ្ទុក","រក្សាទុកឯកសារសម្រាប់ពេលក្រោយ"],["Processor","Carries out instructions","អង្គដំណើរការ","អនុវត្តសេចក្តីបញ្ជា"],["Memory","Temporarily holds information in use","អង្គចងចាំ","រក្សាព័ត៌មានកំពុងប្រើជាបណ្តោះអាសន្ន"],["Operating system","Helps manage the computer","ប្រព័ន្ធប្រតិបត្តិការ","ជួយគ្រប់គ្រងកុំព្យូទ័រ"],["Peripheral","A device connected to a computer","ឧបករណ៍ភ្ជាប់ខាងក្រៅ","ឧបករណ៍ដែលភ្ជាប់នឹងកុំព្យូទ័រ"],["File","Information saved with a name","ឯកសារ","ព័ត៌មានដែលរក្សាទុកដោយមានឈ្មោះ"]],"mouse":[["Select","Click an item to choose it","ជ្រើសរើស","ចុចវត្ថុដើម្បីជ្រើសរើស"],["Icon","A small picture representing an item","រូបតំណាង","រូបភាពតូចតំណាងឱ្យវត្ថុ"],["Open","Double-click an icon to open it","បើក","ចុចពីរដងលើរូបតំណាងដើម្បីបើក"],["Hold","Keep the button pressed","សង្កត់","រក្សាប៊ូតុងឱ្យជាប់"],["Release","Let go of the button","លែងប៊ូតុង","ឈប់សង្កត់ប៊ូតុង"],["Context menu","Options shown after a right-click","ម៉ឺនុយជម្រើស","ជម្រើសដែលបង្ហាញពេលចុចស្តាំ"],["Drag and drop","Move an item by holding and releasing","អូសហើយដាក់","ផ្លាស់ទីវត្ថុដោយសង្កត់ហើយលែង"],["Scroll wheel","Moves a page without dragging the bar","កង់រមូរ","ផ្លាស់ទីទំព័រដោយមិនអូសរបារ"],["Precise click","Point carefully before pressing","ចុចឱ្យចំ","ដាក់ព្រួញឱ្យចំមុនចុច"],["Select and move","Choose the correct item before dragging","ជ្រើសរើសហើយផ្លាស់ទី","ជ្រើសរើសវត្ថុត្រឹមត្រូវមុនអូស"]],"printer":[["Print preview","Inspect the page before printing","មើលមុនបោះពុម្ព","ពិនិត្យទំព័រមុនបោះពុម្ព"],["Page count","The number of pages in a document","ចំនួនទំព័រ","ចំនួនទំព័រក្នុងឯកសារ"],["Single copy","Print one copy of a page","មួយច្បាប់","បោះពុម្ពទំព័រមួយច្បាប់"],["Page size","Choose the size of paper","ទំហំទំព័រ","ជ្រើសរើសទំហំក្រដាស"],["Print queue","A list of jobs waiting to print","បញ្ជីបោះពុម្ព","បញ្ជីការងារកំពុងរង់ចាំបោះពុម្ព"],["Orientation","Choose portrait or landscape","ទិសទំព័រ","ជ្រើសរើសទំព័របញ្ឈរ ឬផ្តេក"],["Page range","Choose which pages to print","ជួរទំព័រ","ជ្រើសរើសទំព័រដែលត្រូវបោះពុម្ព"],["Double-sided","Use both sides when available","បោះពុម្ពសងខាង","ប្រើក្រដាសទាំងសងខាងបើអាច"],["Cancel a job","Stop an unwanted print request","បោះបង់ការបោះពុម្ព","បញ្ឈប់សំណើបោះពុម្ពដែលមិនត្រូវការ"],["Check settings","Review options to avoid waste","ពិនិត្យការកំណត់","ពិនិត្យជម្រើសដើម្បីកុំឱ្យខ្ជះខ្ជាយ"]],"safety":[["Private password","A secret used to protect an account","ពាក្យសម្ងាត់ឯកជន","លេខសម្ងាត់សម្រាប់ការពារគណនី"],["Trusted adult","A person who can help online","មនុស្សធំដែលទុកចិត្ត","មនុស្សដែលអាចជួយនៅលើអ៊ីនធឺណិត"],["Screen break","Look away to rest the eyes","សម្រាកពីអេក្រង់","មើលទៅឆ្ងាយដើម្បីសម្រាកភ្នែក"],["Unknown sender","Someone whose identity is not known","អ្នកផ្ញើមិនស្គាល់","មនុស្សដែលមិនដឹងអត្តសញ្ញាណ"],["Personal details","Information that identifies you","ព័ត៌មានផ្ទាល់ខ្លួន","ព័ត៌មានដែលអាចកំណត់អត្តសញ្ញាណអ្នក"],["Phishing","A trick to steal information","ការបោកយកព័ត៌មាន","ល្បិចដើម្បីលួចព័ត៌មាន"],["Strong password","Use a long, hard-to-guess password","ពាក្យសម្ងាត់រឹងមាំ","ប្រើពាក្យសម្ងាត់វែង និងពិបាកទាយ"],["Verify a request","Check with a trusted adult first","ផ្ទៀងផ្ទាត់សំណើ","ពិនិត្យជាមួយមនុស្សធំដែលទុកចិត្តជាមុន"],["Digital footprint","Information left by online activity","ដានឌីជីថល","ព័ត៌មានដែលបន្សល់ពីសកម្មភាពលើអ៊ីនធឺណិត"],["Report a problem","Tell a trusted adult about unsafe content","រាយការណ៍បញ្ហា","ប្រាប់មនុស្សធំអំពីមាតិកាមិនមានសុវត្ថិភាព"]],"keyboard":[["Capital letter","Use at the start of a name","អក្សរធំ","ប្រើនៅដើមឈ្មោះជាភាសាអង់គ្លេស"],["Lowercase letter","A small form of an English letter","អក្សរតូច","ទម្រង់តូចនៃអក្សរអង់គ្លេស"],["Space","Separates words when typing","ចន្លោះ","បំបែកពាក្យពេលវាយអក្សរ"],["Number keys","Enter numbers into a document","គ្រាប់ចុចលេខ","បញ្ចូលលេខក្នុងឯកសារ"],["Cursor","Shows where the next character appears","ទស្សន៍ទ្រនិច","បង្ហាញកន្លែងដែលតួអក្សរបន្ទាប់នឹងលេចឡើង"],["Shift key","Hold it to type a capital letter","គ្រាប់ចុច Shift","សង្កត់ដើម្បីវាយអក្សរធំ"],["Delete key","Removes the character after the cursor","គ្រាប់ចុច Delete","លុបតួអក្សរបន្ទាប់ពីទស្សន៍ទ្រនិច"],["Question mark","Ends a direct question","សញ្ញាសួរ","ដាក់នៅចុងប្រយោគសំណួរ"],["Comma key","Types a comma between ideas","គ្រាប់ចុចក្បៀស","វាយសញ្ញាក្បៀសរវាងគំនិត"],["Proofread","Check spelling and punctuation after typing","ពិនិត្យអត្ថបទ","ពិនិត្យអក្ខរាវិរុទ្ធ និងសញ្ញាវណ្ណយុត្តិបន្ទាប់ពីវាយ"]],"h_wash":[["Wet hands","Use clean running water first","ធ្វើឱ្យដៃសើម","ប្រើទឹកស្អាតហូរមុន"],["Apply soap","Put soap on wet hands","លាបសាប៊ូ","ដាក់សាប៊ូលើដៃសើម"],["Rub palms","Rub the palms together","ត្រដុសបាតដៃ","ត្រដុសបាតដៃទាំងពីរ"],["Clean thumbs","Rub around each thumb","លាងមេដៃ","ត្រដុសជុំវិញមេដៃនីមួយៗ"],["Dry safely","Use a clean towel or air dry","សម្ងួតដៃ","ប្រើកន្សែងស្អាត ឬទុកឱ្យស្ងួត"],["Before preparing food","Wash to reduce the spread of germs","មុនរៀបចំអាហារ","លាងដៃដើម្បីកាត់បន្ថយការចម្លងមេរោគ"],["After touching rubbish","Wash after handling waste","បន្ទាប់ពីប៉ះសំរាម","លាងដៃក្រោយកាន់សំរាម"],["After coughing","Wash if your hands may be contaminated","បន្ទាប់ពីក្អក","លាងដៃបើដៃអាចមានមេរោគ"],["Fingertips","Clean under and around nails","ចុងម្រាមដៃ","សម្អាតជុំវិញ និងក្រោមក្រចក"],["Clean running water","Helps rinse soap and dirt away","ទឹកស្អាតហូរ","ជួយជម្រះសាប៊ូ និងភាពកខ្វក់ចេញ"]],"h_teeth":[["Gum line","Brush gently where teeth meet gums","គែមអញ្ចាញ","ដុសថ្នមៗត្រង់កន្លែងធ្មេញជួបអញ្ចាញ"],["Front teeth","Clean their outer surfaces","ធ្មេញមុខ","សម្អាតផ្ទៃខាងក្រៅ"],["Back teeth","Brush the chewing surfaces","ធ្មេញក្រោយ","ដុសផ្ទៃទំពារ"],["Toothbrush care","Rinse after brushing","ថែរក្សាច្រាស","លាងច្រាសបន្ទាប់ពីដុស"],["Bedtime","Brush before going to sleep","មុនចូលគេង","ដុសធ្មេញមុនគេង"],["Fluoride","A mineral that helps protect enamel","ហ្វ្លុយអូរីត","សារធាតុរ៉ែជួយការពារស្រោមធ្មេញ"],["Enamel","The hard outer surface of a tooth","ស្រោមធ្មេញ","ផ្ទៃរឹងខាងក្រៅធ្មេញ"],["Dental check","A visit to have teeth examined","ពិនិត្យធ្មេញ","ទៅពិនិត្យសុខភាពធ្មេញ"],["Tooth decay","Damage that can form a cavity","ពុកធ្មេញ","ការខូចខាតដែលអាចបង្កជាប្រហោងធ្មេញ"],["Frequent sugar","Can increase the risk of tooth decay","ស្ករញឹកញាប់","អាចបង្កើនហានិភ័យពុកធ្មេញ"]],"h_cough":[["Cover a sneeze","Use a tissue or your bent elbow","ខ្ទប់ពេលកណ្ដាស់","ប្រើក្រដាស ឬកែងដៃបត់"],["Dispose of tissue","Put a used tissue in a bin","បោះក្រដាសចោល","ដាក់ក្រដាសប្រើរួចក្នុងធុងសំរាម"],["Wash afterwards","Clean hands after touching a tissue","លាងដៃបន្ទាប់","សម្អាតដៃបន្ទាប់ពីប៉ះក្រដាស"],["Feeling unwell","Tell a teacher or trusted adult","មានអារម្មណ៍មិនស្រួល","ប្រាប់គ្រូ ឬមនុស្សធំដែលទុកចិត្ត"],["Open window","Can improve fresh air in a room","បើកបង្អួច","អាចជួយឱ្យខ្យល់បរិសុទ្ធចូលបន្ទប់"],["Respiratory droplets","Small droplets can spread when coughing","ដំណក់ទឹកផ្លូវដង្ហើម","ដំណក់តូចៗអាចរាលដាលពេលក្អក"],["Ventilation","Fresh air moves through a space","ខ្យល់ចេញចូល","ខ្យល់បរិសុទ្ធឆ្លងកាត់កន្លែងមួយ"],["Shared objects","Clean items used by many people","វត្ថុប្រើរួម","សម្អាតវត្ថុដែលមនុស្សជាច្រើនប្រើ"],["Support a classmate","Help them find a trusted adult","ជួយមិត្តរួមថ្នាក់","ជួយគេរកមនុស្សធំដែលទុកចិត្ត"],["Care at home","Follow guidance from a caregiver","ថែទាំនៅផ្ទះ","ធ្វើតាមការណែនាំរបស់អ្នកថែទាំ"]],"h_fuel":[["Energy foods","Help the body move and play","អាហារផ្តល់ថាមពល","ជួយរាងកាយធ្វើចលនា និងលេង"],["Protein foods","Help the body grow and repair","អាហារប្រូតេអ៊ីន","ជួយរាងកាយលូតលាស់ និងជួសជុល"],["Vegetables","Offer vitamins and other nutrients","បន្លែ","ផ្តល់វីតាមីន និងសារធាតុចិញ្ចឹមផ្សេងៗ"],["Safe water","Choose drinking water from a safe source","ទឹកស្អាត","ជ្រើសរើសទឹកផឹកពីប្រភពសុវត្ថិភាព"],["Meal variety","Choose different foods when available","អាហារចម្រុះ","ជ្រើសរើសអាហារផ្សេងៗនៅពេលមាន"],["Nutrients","Substances the body needs","សារធាតុចិញ្ចឹម","សារធាតុដែលរាងកាយត្រូវការ"],["Hydration","Having enough fluid in the body","ជាតិទឹកគ្រប់គ្រាន់","ការមានទឹកគ្រប់គ្រាន់ក្នុងរាងកាយ"],["Food hygiene","Keeping food safe from contamination","អនាម័យអាហារ","រក្សាអាហារឱ្យឆ្ងាយពីការបំពុល"],["Balanced meal","Combines different food groups","អាហារមានតុល្យភាព","រួមបញ្ចូលក្រុមអាហារផ្សេងៗ"],["Food storage","Store food safely to reduce spoilage","ការរក្សាទុកអាហារ","រក្សាអាហារឱ្យបានសុវត្ថិភាពដើម្បីកាត់បន្ថយការខូច"]],"h_mosquito":[["Empty a pot","Remove water collected in a pot","ចាក់ទឹកចេញពីផើង","យកទឹកដក់ចេញពីផើង"],["Cover a jar","Keep stored water covered","គ្របពាង","គ្របទឹកដែលរក្សាទុក"],["Mosquito bite","A bite from a mosquito","មូសខាំ","ការខាំដោយមូស"],["Net","Sleep under a mosquito net","មុង","គេងក្រោមមុង"],["Check the yard","Look for water in containers","ពិនិត្យទីធ្លា","រកមើលទឹកក្នុងធុង"],["Mosquito larvae","Young mosquitoes live in water","ដង្កូវទឹកមូស","មូសវ័យក្មេងរស់នៅក្នុងទឹក"],["Breeding site","A place where mosquitoes reproduce","កន្លែងបង្កាត់ពូជ","កន្លែងដែលមូសបន្តពូជ"],["Dengue","An illness spread by infected mosquitoes","ជំងឺគ្រុនឈាម","ជំងឺឆ្លងតាមមូសដែលផ្ទុកមេរោគ"],["Regular checks","Remove new standing water each week","ពិនិត្យជាប្រចាំ","ចាក់ទឹកដក់ថ្មីចេញរៀងរាល់សប្ដាហ៍"],["Seek help","Tell an adult when you have a fever","សុំជំនួយ","ប្រាប់មនុស្សធំពេលមានគ្រុនក្តៅ"]],"h_sun":[["Wide hat","Shades the face and neck","មួកមាត់ធំ","ផ្តល់ម្លប់ដល់មុខ និងក"],["Shade break","Rest away from direct sunlight","សម្រាកក្នុងម្លប់","សម្រាកឆ្ងាយពីពន្លឺថ្ងៃផ្ទាល់"],["Drink water","Replace fluid lost in the heat","ផឹកទឹក","បំពេញជាតិទឹកដែលបាត់បង់ពេលក្តៅ"],["Cover skin","Use clothing for sun protection","គ្របស្បែក","ប្រើសម្លៀកបំពាក់ការពារពន្លឺថ្ងៃ"],["Tell a teacher","Ask for help if feeling too hot","ប្រាប់គ្រូ","សុំជំនួយពេលមានអារម្មណ៍ក្តៅខ្លាំង"],["Ultraviolet light","Invisible rays that can harm skin","កាំរស្មីអ៊ុលត្រាវីយូឡេ","កាំរស្មីមើលមិនឃើញដែលអាចប៉ះពាល់ស្បែក"],["Sunburn","Skin injury caused by too much UV","រលាកថ្ងៃ","ស្បែករងរបួសដោយកាំរស្មីថ្ងៃច្រើនពេក"],["Reapply sunscreen","Follow the product directions","លាបឡេម្តងទៀត","ធ្វើតាមការណែនាំលើផលិតផល"],["Heat warning","Dizziness is a reason to tell an adult","សញ្ញាក្តៅខ្លាំង","វិលមុខជាមូលហេតុត្រូវប្រាប់មនុស្សធំ"],["Combine protection","Use shade, clothes and sunscreen together","ប្រើការការពាររួមគ្នា","ប្រើម្លប់ សម្លៀកបំពាក់ និងឡេរួមគ្នា"]],"b_bubble":[["Ask before borrowing","Respect a friend's belongings","សួរមុនខ្ចី","គោរពរបស់មិត្ត"],["Notice a step back","Give the person more room","សង្កេតពេលគេថយក្រោយ","ទុកចន្លោះឱ្យគេបន្ថែម"],["Different comfort","People may want different amounts of space","ភាពស្រួលខុសគ្នា","មនុស្សអាចចង់បានចន្លោះខុសគ្នា"],["Knock first","Ask before entering a private room","គោះទ្វារជាមុន","សួរមុនចូលបន្ទប់ឯកជន"],["Respect belongings","Do not take things without permission","គោរពរបស់របរ","កុំយករបស់ដោយគ្មានការអនុញ្ញាត"],["Physical boundary","A limit about touch and space","ព្រំដែនរាងកាយ","ដែនកំណត់អំពីការប៉ះ និងលំហ"],["Digital boundary","A limit about online information","ព្រំដែនឌីជីថល","ដែនកំណត់អំពីព័ត៌មានតាមអ៊ីនធឺណិត"],["Emotional boundary","A limit about feelings and sharing","ព្រំដែនអារម្មណ៍","ដែនកំណត់អំពីអារម្មណ៍ និងការចែករំលែក"],["Check in","Ask whether someone feels comfortable","សួរសុខទុក្ខ","សួរថាគេមានអារម្មណ៍ស្រួលឬទេ"],["Respect a refusal","Stop even when you disagree","គោរពការបដិសេធ","ឈប់ទោះបីអ្នកមិនយល់ស្របក៏ដោយ"]],"b_consent":[["Ask clearly","Give a person a real choice","សួរឱ្យច្បាស់","ផ្តល់ជម្រើសពិតប្រាកដឱ្យគេ"],["Listen to no","Stop when someone refuses","ស្តាប់ពាក្យទេ","ឈប់ពេលនរណាម្នាក់បដិសេធ"],["Wait for an answer","Do not assume agreement","រង់ចាំចម្លើយ","កុំសន្មតថាគេយល់ព្រម"],["Change your mind","You can stop an activity","ប្តូរចិត្ត","អ្នកអាចឈប់ធ្វើសកម្មភាព"],["Offer a wave","Choose a greeting without touch","ផ្តល់ការគ្រវីដៃ","ជ្រើសរើសការស្វាគមន៍ដោយមិនប៉ះ"],["Freely given","Agreement without pressure","យល់ព្រមដោយសេរី","ការយល់ព្រមដោយគ្មានសម្ពាធ"],["Ongoing choice","Check that everyone still agrees","ជម្រើសបន្ត","ពិនិត្យថាអ្នកទាំងអស់នៅតែយល់ព្រម"],["Silence","Not a clear yes","ភាពស្ងៀមស្ងាត់","មិនមែនជាការយល់ព្រមច្បាស់លាស់"],["Pressure","Repeated demands can make choice difficult","សម្ពាធ","ការទាមទារម្តងហើយម្តងទៀតអាចធ្វើឱ្យពិបាកជ្រើសរើស"],["Respect boundaries","Accept a person's decision without arguing","គោរពព្រំដែន","ទទួលយកការសម្រេចចិត្តរបស់គេដោយមិនប្រកែក"]],"b_redflags":[["Unsafe request","Tell a trusted adult","សំណើមិនមានសុវត្ថិភាព","ប្រាប់មនុស្សធំដែលទុកចិត្ត"],["Private address","Keep it away from strangers","អាសយដ្ឋានឯកជន","កុំប្រាប់មនុស្សមិនស្គាល់"],["Scary secret","You can ask for help","អាថ៌កំបាំងគួរឱ្យភ័យ","អ្នកអាចសុំជំនួយបាន"],["Unknown message","Pause and ask an adult","សារមិនស្គាល់","ឈប់ ហើយសួរមនុស្សធំ"],["Trusted helper","Someone who will listen and help","អ្នកជួយដែលទុកចិត្ត","មនុស្សដែលស្តាប់ និងជួយ"],["Online pressure","Requests that make you uncomfortable need adult help","សម្ពាធតាមអ៊ីនធឺណិត","សំណើដែលធ្វើឱ្យមិនស្រួលត្រូវការជំនួយពីមនុស្សធំ"],["Personal image","Ask an adult before sharing a photo","រូបភាពផ្ទាល់ខ្លួន","សួរមនុស្សធំមុនចែករំលែករូបថត"],["Threatening message","Do not respond; show a trusted adult","សារគំរាមកំហែង","កុំឆ្លើយតប ហើយបង្ហាញមនុស្សធំដែលទុកចិត្ត"],["Unexpected link","Check with an adult before opening","តំណដែលមិនបានរំពឹង","សួរមនុស្សធំមុនបើក"],["Keep seeking help","Tell another trusted adult if needed","បន្តស្វែងរកជំនួយ","ប្រាប់មនុស្សធំម្នាក់ទៀតបើចាំបាច់"]],"b_helpers":[["School teacher","Ask for help at school","គ្រូនៅសាលា","សុំជំនួយនៅសាលា"],["Family helper","Talk to a safe family member","អ្នកជួយក្នុងគ្រួសារ","និយាយជាមួយសមាជិកគ្រួសារដែលមានសុវត្ថិភាព"],["Explain clearly","Say what help you need","ពន្យល់ឱ្យច្បាស់","និយាយថាអ្នកត្រូវការជំនួយអ្វី"],["Listen to a friend","Take their concern seriously","ស្តាប់មិត្ត","យកចិត្តទុកដាក់ចំពោះក្តីបារម្ភរបស់គេ"],["Ask privately","Request a safe place to talk","សុំនិយាយឯកជន","សុំកន្លែងសុវត្ថិភាពដើម្បីនិយាយ"],["Support network","Several trusted people who can help","ក្រុមអ្នកគាំទ្រ","មនុស្សដែលទុកចិត្តជាច្រើននាក់អាចជួយ"],["Keep telling","Find another adult if the first cannot help","បន្តប្រាប់","រកមនុស្សធំម្នាក់ទៀតបើអ្នកដំបូងមិនអាចជួយ"],["Immediate danger","Find an adult straight away","គ្រោះថ្នាក់ភ្លាមៗ","រកមនុស្សធំភ្លាម"],["Respond kindly","Listen without blaming a friend","ឆ្លើយតបដោយចិត្តល្អ","ស្តាប់ដោយមិនបន្ទោសមិត្ត"],["Do not promise secrecy","Get help when someone's safety is at risk","កុំសន្យារក្សាការសម្ងាត់","រកជំនួយពេលសុវត្ថិភាពនរណាម្នាក់ស្ថិតក្នុងគ្រោះថ្នាក់"]],"b_touch":[["Body ownership","Your body belongs to you","រាងកាយជារបស់អ្នក","រាងកាយអ្នកជារបស់អ្នក"],["Ask before touch","Check whether the person agrees","សួរមុនប៉ះ","សួរថាតើគេយល់ព្រមឬទេ"],["Say stop","You can tell someone to stop","និយាយថាឈប់","អ្នកអាចប្រាប់នរណាម្នាក់ឱ្យឈប់"],["Move to safety","Go to a safe place when possible","ទៅកន្លែងសុវត្ថិភាព","ទៅកន្លែងសុវត្ថិភាពបើអាច"],["Tell a helper","Speak to a trusted adult","ប្រាប់អ្នកជួយ","និយាយជាមួយមនុស្សធំដែលទុកចិត្ត"],["Private parts","Parts normally covered by underwear","ផ្នែកឯកជន","ផ្នែកដែលខោទ្រនាប់គ្របជាទូទៅ"],["Medical care","A trusted adult can explain health care","ការថែទាំសុខភាព","មនុស្សធំដែលទុកចិត្តអាចពន្យល់អំពីការព្យាបាល"],["Not your fault","Unwanted touch is never the child's fault","មិនមែនជាកំហុសរបស់អ្នក","ការប៉ះដែលមិនចង់បានមិនមែនជាកំហុសរបស់កុមារទេ"],["Keep telling","Ask another trusted adult for help","បន្តប្រាប់","សុំជំនួយពីមនុស្សធំម្នាក់ទៀតដែលទុកចិត្ត"],["Privacy","Children can speak to an adult privately","ភាពឯកជន","កុមារអាចនិយាយជាឯកជនជាមួយមនុស្សធំ"]],"r_cross":[["Find a crossing","Choose a safer place to cross","រកកន្លែងឆ្លង","ជ្រើសរើសកន្លែងឆ្លងមានសុវត្ថិភាពជាង"],["Stop at the edge","Wait before stepping onto the road","ឈប់នៅគែមផ្លូវ","រង់ចាំមុនដើរចូលផ្លូវ"],["Look both ways","Check for vehicles from each direction","មើលទាំងសងខាង","ពិនិត្យយានយន្តពីគ្រប់ទិស"],["Listen carefully","Listen for traffic you cannot see","ស្តាប់ដោយប្រុងប្រយ័ត្ន","ស្តាប់សំឡេងយានយន្តដែលមើលមិនឃើញ"],["Walk across","Cross without running","ដើរឆ្លង","ឆ្លងដោយមិនរត់"],["Blocked view","Parked vehicles can hide moving traffic","ទិដ្ឋភាពបាំង","ឡានចតអាចបាំងយានយន្តកំពុងចលនា"],["Moving traffic","Keep watching while crossing","យានយន្តកំពុងចលនា","បន្តមើលពេលឆ្លងផ្លូវ"],["Crossing signal","Wait for the pedestrian signal and check traffic","សញ្ញាអ្នកថ្មើរជើង","រង់ចាំសញ្ញា និងពិនិត្យយានយន្ត"],["Adult support","Ask a trusted adult for crossing help","ជំនួយមនុស្សធំ","សុំឱ្យមនុស្សធំដែលទុកចិត្តជួយឆ្លង"],["Driveway","Look for vehicles entering or leaving","ផ្លូវចូលឡាន","មើលយានយន្តដែលចូល ឬចេញ"]],"r_helmet":[["Correct fit","A helmet should sit snugly","មួកសម","មួកសុវត្ថិភាពគួរសមក្បាល"],["Buckle","Fasten the chin strap","ក្បាលចាក់","ចាក់ខ្សែក្រោមចង្កា"],["Brake check","Test brakes before a ride","ពិនិត្យហ្វ្រាំង","សាកហ្វ្រាំងមុនជិះ"],["Handlebars","Hold them with both hands","ដៃចង្កូត","កាន់ដោយដៃទាំងពីរ"],["Safer practice","Ride away from moving traffic","ហាត់ដោយសុវត្ថិភាព","ជិះឆ្ងាយពីយានយន្ត"],["Helmet damage","Ask an adult to check a damaged helmet","មួកខូច","សុំមនុស្សធំពិនិត្យមួកដែលខូច"],["Visibility","Wear bright clothing so others can see you","ការមើលឃើញ","ពាក់សម្លៀកបំពាក់ភ្លឺដើម្បីឱ្យអ្នកដទៃមើលឃើញ"],["Road awareness","Watch for vehicles and pedestrians","ការប្រុងប្រយ័ត្នលើផ្លូវ","មើលយានយន្ត និងអ្នកថ្មើរជើង"],["Bike maintenance","Check tyres and brakes regularly","ថែទាំកង់","ពិនិត្យកង់ និងហ្វ្រាំងជាប្រចាំ"],["Follow local rules","Ask an adult about safe places to ride","គោរពច្បាប់មូលដ្ឋាន","សួរមនុស្សធំអំពីកន្លែងជិះដែលមានសុវត្ថិភាព"]],"r_signs":[["Red signal","Stop and wait","សញ្ញាក្រហម","ឈប់ ហើយរង់ចាំ"],["Green signal","Go only when safe","សញ្ញាបៃតង","ទៅតែនៅពេលមានសុវត្ថិភាព"],["Pedestrian crossing","A marked place to cross","គំនូសឆ្លងផ្លូវ","កន្លែងសម្គាល់សម្រាប់ឆ្លង"],["Stop sign","A sign telling drivers to stop","ស្លាកឈប់","ស្លាកប្រាប់អ្នកបើកបរឱ្យឈប់"],["Footpath","A path for people walking","ចិញ្ចើមផ្លូវ","ផ្លូវសម្រាប់អ្នកថ្មើរជើង"],["Traffic signal","Controls movements at a junction","ភ្លើងសញ្ញាចរាចរណ៍","គ្រប់គ្រងចលនានៅផ្លូវប្រសព្វ"],["Pedestrian signal","Shows when people may cross","ភ្លើងអ្នកថ្មើរជើង","បង្ហាញពេលអ្នកថ្មើរជើងអាចឆ្លង"],["Check turning vehicles","Look for vehicles even at a crossing","ពិនិត្យយានយន្តបត់","មើលយានយន្តទោះនៅកន្លែងឆ្លងក៏ដោយ"],["Warning sign","Alerts road users to a hazard","ស្លាកព្រមាន","ជូនដំណឹងអ្នកប្រើផ្លូវអំពីគ្រោះថ្នាក់"],["Safe decision","Wait when the road is not clear","សម្រេចចិត្តមានសុវត្ថិភាព","រង់ចាំនៅពេលផ្លូវមិនទាន់ទំនេរ"]]};
      Object.assign(LESSONS,{"en_basic":{"en":"Question words and basics","kh":"ពាក្យសំណួរ និងមូលដ្ឋាន","level":1,"pairs":[["Who","Asks about a person","អ្នកណា","សួរអំពីមនុស្ស"],["What","Asks about a thing or action","អ្វី","សួរអំពីវត្ថុ ឬសកម្មភាព"],["When","Asks about time","ពេលណា","សួរអំពីពេលវេលា"],["Where","Asks about a place","កន្លែងណា","សួរអំពីទីកន្លែង"],["Why","Asks for a reason","ហេតុអ្វី","សួរអំពីមូលហេតុ"],["How","Asks about a way or condition","យ៉ាងដូចម្តេច","សួរអំពីរបៀប ឬស្ថានភាព"],["Which","Asks someone to choose","មួយណា","សួរឱ្យជ្រើសរើស"],["Whose","Asks who owns something","របស់អ្នកណា","សួរថារបស់នោះជារបស់អ្នកណា"],["How many","Asks for a count","ប៉ុន្មាន","សួរអំពីចំនួនដែលអាចរាប់បាន"],["How much","Asks about an amount or price","ប៉ុន្មានដែរ","សួរអំពីបរិមាណ ឬតម្លៃ"]]},"en_sentence":{"en":"Everyday sentences","kh":"ប្រយោគប្រចាំថ្ងៃ","level":2,"pairs":[["What is your name?","Ask someone their name.","តើអ្នកឈ្មោះអ្វី?","សួរឈ្មោះរបស់នរណាម្នាក់។"],["Where is the book?","Ask about the book's location.","តើសៀវភៅនៅឯណា?","សួរអំពីទីតាំងសៀវភៅ។"],["Who is your teacher?","Ask about a person's teacher.","តើអ្នកណាជាគ្រូរបស់អ្នក?","សួរអំពីគ្រូរបស់មនុស្សម្នាក់។"],["When do we eat?","Ask about the time of a meal.","តើយើងញ៉ាំអាហារពេលណា?","សួរអំពីពេលញ៉ាំអាហារ។"],["Why are you happy?","Ask for the reason for happiness.","ហេតុអ្វីអ្នកសប្បាយ?","សួរអំពីមូលហេតុដែលសប្បាយ។"],["How are you?","Ask how someone is feeling.","តើអ្នកសុខសប្បាយទេ?","សួរអំពីសុខទុក្ខរបស់នរណាម្នាក់។"],["Please help me.","Politely ask for help.","សូមជួយខ្ញុំ។","សុំជំនួយដោយគួរសម។"],["I like reading.","Say what activity you enjoy.","ខ្ញុំចូលចិត្តអាន។","និយាយអំពីសកម្មភាពដែលចូលចិត្ត។"],["This is my friend.","Introduce a friend.","នេះគឺជាមិត្តរបស់ខ្ញុំ។","ណែនាំមិត្តម្នាក់។"],["We are at school.","Say where a group is.","យើងនៅសាលារៀន។","និយាយពីកន្លែងដែលក្រុមស្ថិតនៅ។"]]},"en_grammar":{"en":"Grammar and punctuation","kh":"វេយ្យាករណ៍ និងសញ្ញាវណ្ណយុត្តិ","level":3,"pairs":[["Noun","Names a person, place or thing.","នាម","ពាក្យសម្រាប់ហៅមនុស្ស ទីកន្លែង ឬវត្ថុ។"],["Verb","Shows an action or state.","កិរិយាសព្ទ","ពាក្យបង្ហាញសកម្មភាព ឬស្ថានភាព។"],["Adjective","Describes a noun.","គុណនាម","ពាក្យពិពណ៌នានាម។"],["Pronoun","Takes the place of a noun.","សព្វនាម","ពាក្យប្រើជំនួសនាម។"],["Subject","The person or thing a sentence is about.","ប្រធាន","មនុស្ស ឬវត្ថុដែលប្រយោគនិយាយអំពី។"],["Full stop (.)","Ends a statement.","សញ្ញាចុច (.)","ដាក់ចុងប្រយោគប្រាប់។"],["Question mark (?)","Ends a direct question.","សញ្ញាសួរ (?)","ដាក់ចុងប្រយោគសំណួរ។"],["Exclamation mark (!)","Shows strong feeling or emphasis.","សញ្ញាឧទាន (!)","បង្ហាញអារម្មណ៍ខ្លាំង ឬការសង្កត់ន័យ។"],["Comma (,)","Separates items in a list.","សញ្ញាក្បៀស (,)","បំបែកធាតុក្នុងបញ្ជី។"],["Capital letter","Begins an English sentence or name.","អក្សរធំ","ចាប់ផ្តើមប្រយោគ ឬឈ្មោះជាភាសាអង់គ្លេស។"]]},"math_count":{"en":"Counting and numbers","kh":"ការរាប់ និងចំនួន","level":1,"pairs":[["One","1 item","មួយ","វត្ថុ ១"],["Two","2 items","ពីរ","វត្ថុ ២"],["Three","3 items","បី","វត្ថុ ៣"],["Four","4 items","បួន","វត្ថុ ៤"],["Five","5 items","ប្រាំ","វត្ថុ ៥"],["Six","6 items","ប្រាំមួយ","វត្ថុ ៦"],["Seven","7 items","ប្រាំពីរ","វត្ថុ ៧"],["Eight","8 items","ប្រាំបី","វត្ថុ ៨"],["Nine","9 items","ប្រាំបួន","វត្ថុ ៩"],["Ten","10 items","ដប់","វត្ថុ ១០"]]},"math_add":{"en":"Addition and subtraction","kh":"ការបូក និងការដក","level":2,"pairs":[["2 + 3","5","២ + ៣","៥"],["4 + 3","7","៤ + ៣","៧"],["5 + 4","9","៥ + ៤","៩"],["6 + 4","10","៦ + ៤","១០"],["5 + 7","12","៥ + ៧","១២"],["8 − 2","6","៨ − ២","៦"],["10 − 2","8","១០ − ២","៨"],["15 − 4","11","១៥ − ៤","១១"],["20 − 7","13","២០ − ៧","១៣"],["18 − 4","14","១៨ − ៤","១៤"]]},"math_multiply":{"en":"Multiplication and division","kh":"ការគុណ និងការចែក","level":3,"pairs":[["2 × 3","6","២ × ៣","៦"],["2 × 4","8","២ × ៤","៨"],["3 × 3","9","៣ × ៣","៩"],["3 × 4","12","៣ × ៤","១២"],["3 × 5","15","៣ × ៥","១៥"],["4 × 4","16","៤ × ៤","១៦"],["6 ÷ 3","2","៦ ÷ ៣","២"],["12 ÷ 3","4","១២ ÷ ៣","៤"],["20 ÷ 4","5","២០ ÷ ៤","៥"],["21 ÷ 3","7","២១ ÷ ៣","៧"]]}});
      const LEVEL_BASE_INDEX={"parts":{"2":[0,1,2,3,4],"3":[5,6,7,8,9]},"mouse":{"2":[0,1,2,3,4],"3":[5,6,7,8,9]},"printer":{"2":[0,1,2,3,4],"3":[5,6,7,8,9]},"safety":{"2":[0,2,3,4,5],"3":[5,6,7,8,9]},"keyboard":{"2":[0,1,2,3,4],"3":[5,6,7,8,9]},"h_wash":{"2":[0,1,2,3,4],"3":[5,6,7,8,9]},"h_teeth":{"2":[0,1,2,3,4],"3":[5,6,7,8,9]},"h_cough":{"2":[0,1,2,3,4],"3":[5,6,7,8,9]},"h_fuel":{"2":[1,3,4,5,6],"3":[5,6,7,8,9]},"h_mosquito":{"2":[0,1,2,3,5],"3":[5,6,7,8,9]},"h_sun":{"2":[0,1,2,3,4],"3":[0,5,7,8,9]},"b_bubble":{"2":[0,1,2,3,4],"3":[5,6,7,8,9]},"b_consent":{"2":[0,1,2,4,5],"3":[5,6,7,8,9]},"b_redflags":{"2":[1,2,3,4,5],"3":[0,5,6,7,8]},"b_helpers":{"2":[0,1,2,3,4],"3":[5,6,7,8,9]},"b_touch":{"2":[0,1,2,3,4],"3":[0,1,5,7,9]},"r_cross":{"2":[0,1,2,3,4],"3":[5,6,7,8,9]},"r_helmet":{"2":[0,1,2,3,4],"3":[5,6,7,8,9]},"r_signs":{"2":[1,3,4,5,8],"3":[5,6,7,8,9]}};
      Object.assign(LESSONS,{"care_daily":{"en":"Handwashing, Hygiene and Manners","kh":"ការលាងដៃ អនាម័យ និងសុជីវធម៌","pairs":[["Soap","Helps remove germs","សាប៊ូ","ជួយកម្ចាត់មេរោគ"],["Twenty seconds","A good time to scrub","ម្ភៃវិនាទី","រយៈពេលសមស្របសម្រាប់ត្រដុសដៃ"],["Before eating","Wash hands before a meal","មុនពេលញ៉ាំអាហារ","លាងដៃមុនញ៉ាំអាហារ"],["After the toilet","Wash hands after using the toilet","បន្ទាប់ពីប្រើបង្គន់","លាងដៃបន្ទាប់ពីប្រើបង្គន់"],["Between fingers","Rub between all fingers","ចន្លោះម្រាមដៃ","ត្រដុសចន្លោះម្រាមដៃទាំងអស់"],["Toothbrush","Used to clean teeth","ច្រាសដុសធ្មេញ","ប្រើសម្រាប់សម្អាតធ្មេញ"],["Twice a day","Brush morning and night","ពីរដងក្នុងមួយថ្ងៃ","ដុសធ្មេញព្រឹក និងយប់"],["Fluoride toothpaste","Helps protect teeth","ថ្នាំដុសធ្មេញមានហ្វ្លុយអូរីត","ជួយការពារធ្មេញ"],["Bent elbow","Cover a cough or sneeze","កែងដៃបត់","ខ្ទប់ពេលក្អក ឬកណ្ដាស់"],["Tissue","Cover a cough and throw it away","ក្រដាសជូតមាត់","ខ្ទប់ពេលក្អក ហើយបោះចោល"]]},"care_wellbeing":{"en":"Food, sun and mosquito safety","kh":"អាហារ ពន្លឺថ្ងៃ និងសុវត្ថិភាពពីមូស","pairs":[["Safe water","Helps keep us hydrated","ទឹកស្អាតសម្រាប់ផឹក","ជួយរក្សាជាតិទឹកក្នុងខ្លួន"],["Fruit","Provides nutrients","ផ្លែឈើ","ផ្តល់សារធាតុចិញ្ចឹម"],["Vegetables","Add variety to meals","បន្លែ","បន្ថែមភាពចម្រុះដល់អាហារ"],["Variety","Choose different foods","ភាពចម្រុះ","ជ្រើសរើសអាហារផ្សេងៗគ្នា"],["Shade","A place away from direct sun","ម្លប់","កន្លែងដែលមិនត្រូវពន្លឺថ្ងៃផ្ទាល់"],["Hat","Helps protect face and head","មួក","ជួយការពារមុខ និងក្បាល"],["Sunscreen","Helps protect exposed skin","ឡេការពារកម្តៅថ្ងៃ","ជួយការពារស្បែកដែលប៉ះពន្លឺថ្ងៃ"],["Standing water","A place mosquitoes can breed","ទឹកដក់","កន្លែងដែលមូសអាចបង្កាត់ពូជ"],["Empty containers","Remove collected water","ធុងទទេ","ចាក់ទឹកដែលដក់ចេញ"],["Mosquito net","Can help prevent bites","មុង","អាចជួយការពារមូសខាំ"]]},"care_boundaries":{"en":"Personal safety, boundaries and trusted helpers","kh":"សុវត្ថិភាពផ្ទាល់ខ្លួន ព្រំដែន និងអ្នកជួយដែលទុកចិត្ត","pairs":[["Personal space","The space around a person","លំហផ្ទាល់ខ្លួន","ចន្លោះជុំវិញមនុស្សម្នាក់"],["Step back","Give someone more space","ថយក្រោយ","ទុកចន្លោះឱ្យអ្នកដទៃបន្ថែម"],["Ask first","Check before a hug or touch","សួរជាមុន","សុំអនុញ្ញាតមុនឱប ឬប៉ះ"],["No","Stop and respect the answer","ទេ","ឈប់ ហើយគោរពចម្លើយ"],["Change of mind","Someone may decide to stop","ប្តូរចិត្ត","មនុស្សអាចសម្រេចចិត្តឈប់"],["Your body","Belongs to you","រាងកាយរបស់អ្នក","ជារបស់អ្នក"],["Private parts","Parts covered by underwear","ផ្នែកឯកជន","ផ្នែកដែលខោទ្រនាប់គ្រប"],["Unsafe secret","Tell a trusted adult","អាថ៌កំបាំងមិនមានសុវត្ថិភាព","ប្រាប់មនុស្សធំដែលទុកចិត្ត"],["Trusted adult","Someone who listens and helps","មនុស្សធំដែលទុកចិត្ត","អ្នកដែលស្តាប់ និងជួយ"],["Not your fault","Unwanted touch is not your fault","មិនមែនជាកំហុសរបស់អ្នក","ការប៉ះដែលមិនចង់បានមិនមែនជាកំហុសរបស់អ្នក"]]},"care_roads":{"en":"Crossing roads and road signs","kh":"ការឆ្លងផ្លូវ និងស្លាកចរាចរណ៍","pairs":[["Stop","Wait before crossing","ឈប់","រង់ចាំមុនឆ្លងផ្លូវ"],["Look","Check both directions for traffic","មើល","មើលយានយន្តទាំងសងខាង"],["Listen","Listen for approaching vehicles","ស្តាប់","ស្តាប់សំឡេងយានយន្តដែលជិតមក"],["Safe crossing","Use a crossing where available","កន្លែងឆ្លងមានសុវត្ថិភាព","ប្រើកន្លែងឆ្លងផ្លូវនៅពេលមាន"],["Trusted adult","Ask for help when needed","មនុស្សធំដែលទុកចិត្ត","សុំជំនួយនៅពេលត្រូវការ"],["Walk","Cross carefully without running","ដើរ","ឆ្លងដោយប្រុងប្រយ័ត្ន កុំរត់"],["Red light","Stop and wait","ភ្លើងក្រហម","ឈប់ ហើយរង់ចាំ"],["Green light","Traffic may go when safe","ភ្លើងបៃតង","យានយន្តអាចទៅពេលមានសុវត្ថិភាព"],["Stop sign","Drivers must stop","ស្លាកឈប់","អ្នកបើកបរត្រូវឈប់"],["Road signs","Give road users information","ស្លាកសញ្ញាផ្លូវ","ផ្តល់ព័ត៌មានដល់អ្នកប្រើផ្លូវ"]]}});
      Object.assign(LESSONS,{"care_healthy_foods":{"en":"Healthy foods","kh":"អាហារដែលមានសុខភាពល្អ","pairs":[["Safe water","Helps keep us hydrated","ទឹកស្អាតសម្រាប់ផឹក","ជួយរក្សាជាតិទឹកក្នុងខ្លួន"],["Fruit","Provides nutrients","ផ្លែឈើ","ផ្តល់សារធាតុចិញ្ចឹម"],["Vegetables","Add variety to meals","បន្លែ","បន្ថែមភាពចម្រុះដល់អាហារ"],["Rice","Can provide energy","អង្ករ ឬបាយ","អាចផ្តល់ថាមពល"],["Eggs","Provide protein","ស៊ុត","ផ្តល់ប្រូតេអ៊ីន"],["Clean hands","Wash before eating","ដៃស្អាត","លាងដៃមុនញ៉ាំអាហារ"],["Clean utensils","Help keep food clean","ឧបករណ៍ញ៉ាំស្អាត","ជួយរក្សាអាហារឱ្យស្អាត"],["Variety","Choose different foods","ភាពចម្រុះ","ជ្រើសរើសអាហារផ្សេងៗគ្នា"],["Breakfast","A meal eaten in the morning","អាហារពេលព្រឹក","អាហារដែលញ៉ាំនៅពេលព្រឹក"],["Thirst","A reminder to drink water","ស្រេកទឹក","ជាសញ្ញារំលឹកឱ្យផឹកទឹក"]]}});
      const SECTION_IDS={tech:['parts','mouse','printer','safety','keyboard'],hygiene:['h_wash','h_teeth','h_cough','h_fuel','h_mosquito','h_sun'],boundaries:['b_bubble','b_consent','b_redflags','b_helpers','b_touch'],road:['r_cross','r_helmet','r_signs'],english:['en_basic','en_sentence','en_grammar'],maths:['math_count','math_add','math_multiply']};
      const SEC={tech:['Digital Tech','បច្ចេកវិទ្យាឌីជីថល','💻'],hygiene:['Health Promotion','ការលើកកម្ពស់សុខភាព','🩺'],boundaries:['Personal Boundaries','ព្រំដែនផ្ទាល់ខ្លួន','🛡️'],road:['Road Safety','សុវត្ថិភាពចរាចរណ៍','🚦'],english:['English','ភាសាអង់គ្លេស','📖'],maths:['Mathematics','គណិតវិទ្យា','🔢']};
      const CUSTOM_SUBJECT_KEY='handa_custom_subjects_v1';
      let customSubjects=[];
      try{const saved=JSON.parse(localStorage.getItem(CUSTOM_SUBJECT_KEY)||'[]');if(Array.isArray(saved))customSubjects=saved.filter(x=>x&&typeof x.id==='string'&&/^custom_subject_[a-z0-9_]+$/.test(x.id)&&typeof x.en==='string'&&typeof x.kh==='string'&&(x.en.trim()||x.kh.trim())&&typeof x.icon==='string').map(x=>({id:x.id,en:x.en,kh:x.kh,icon:x.icon,levels:!!x.levels,category:x.category==='core'?'core':'elective'}));}catch(e){}
      customSubjects.forEach(x=>{SEC[x.id]=[x.en,x.kh,x.icon];SECTION_IDS[x.id]=[];});
      function hasLevels(section){return ['english','maths'].includes(section)||customSubjects.some(x=>x.id===section&&x.levels);}
      const DELETED_MODULE_KEY='handa_removed_modules_v1';
      let removedModules=new Set();
      try{const saved=JSON.parse(localStorage.getItem(DELETED_MODULE_KEY)||'[]');if(Array.isArray(saved))removedModules=new Set(saved.filter(id=>typeof id==='string'));}catch(e){}
      function moduleIsCore(id){return id==='english'||id==='maths'||customSubjects.some(x=>x.id===id&&x.category==='core');}
      function refreshSubjectMenu(){
        const core=document.getElementById('custom-core-subjects'), electives=document.getElementById('custom-elective-subjects');if(!core||!electives)return;
        core.innerHTML='';electives.innerHTML='';
        ['tech','hygiene'].forEach(id=>{const b=document.querySelector('.module-menu-list [data-section="'+id+'"]');if(b)b.hidden=removedModules.has(id);});
        customSubjects.filter(subject=>!removedModules.has(subject.id)).forEach(subject=>{const button=document.createElement('button');button.type='button';button.className='module-menu-item';button.dataset.section=subject.id;const icon=document.createElement('span');icon.className='module-menu-icon';icon.textContent=subject.icon;const text=document.createElement('span');const name=document.createElement('strong');name.textContent=T(subject.en,subject.kh);const sub=document.createElement('small');sub.textContent=T('Your module','មេរៀនរបស់អ្នក');text.append(name,sub);const arrow=document.createElement('span');arrow.className='module-arrow';arrow.textContent='→';button.append(icon,text,arrow);button.addEventListener('click',()=>chooseMenuModule(subject.id));(subject.category==='core'?core:electives).appendChild(button);});
      }
      function deleteModule(){
        const id=state.activeSection;if(!id||moduleIsCore(id)||!SEC[id]||removedModules.has(id))return;
        const name=T(SEC[id][0],SEC[id][1]);
        if(!confirm(T('Remove “'+name+'” from the menu? Its topics will no longer be accessible.','លុប “'+name+'” ចេញពីម៉ឺនុយ? ប្រធានបទរបស់វានឹងមិនអាចបើកបានទៀតទេ។')))return;
        const updated=new Set(removedModules);updated.add(id);
        try{localStorage.setItem(DELETED_MODULE_KEY,JSON.stringify([...updated]));}catch(e){alert(T('Could not save this change. Browser storage may be blocked or full.','មិនអាចរក្សាទុកការផ្លាស់ប្ដូរនេះបានទេ។ ទំហំផ្ទុកអាចពេញ ឬត្រូវបានរារាំង។'));return;}
        removedModules=updated;undoableTopics.clear();state.activeSection='';state.activeModule='map';saveState();updateHeaderUI();refreshSubjectMenu();renderActiveStage();showToast(T('Module removed.','បានលុបមុខវិជ្ជា។'));
      }
      let editingSubjectId=null;
      function openSubjectCreator(id){
        const form=document.getElementById('subject-creator'), subject=customSubjects.find(x=>x.id===id);
        editingSubjectId=subject?subject.id:null;form.reset();form.hidden=false;const modal=form.closest('.module-modal-card');modal.classList.add('creator-active');modal.scrollTop=0;
        document.getElementById('subject-error').textContent='';
        document.getElementById('subject-form-title').textContent=subject?T('Edit module','កែប្រែមុខវិជ្ជា'):T('Create a new module','បង្កើតមុខវិជ្ជាថ្មី');
        document.getElementById('subject-save-button').textContent=subject?T('Save module','រក្សាទុកមុខវិជ្ជា'):T('Create module','បង្កើតមុខវិជ្ជា');
        document.getElementById('subject-name-en').value=subject?subject.en:'';
        document.getElementById('subject-name-kh').value=subject?subject.kh:'';
        document.getElementById('subject-icon').value=subject?subject.icon:'📘';
        document.getElementById('subject-levels').checked=subject?subject.levels:false;
        const category=document.getElementById('subject-category');category.options[0].textContent=T('Core subjects','មុខវិជ្ជាស្នូល');category.options[1].textContent=T('Electives','មុខវិជ្ជាជ្រើសរើស');category.value=subject?subject.category:'elective';
        document.getElementById('subject-name-en').focus({preventScroll:true});
      }
      function editSubject(){if(!customSubjects.some(x=>x.id===state.activeSection))return;const id=state.activeSection;const panel=document.getElementById('module-menu-panel');if(panel.hidden||panel.classList.contains('module-closing'))toggleModuleMenu();openSubjectCreator(id);}
      function closeSubjectCreator(){const form=document.getElementById('subject-creator');form.hidden=true;form.reset();form.closest('.module-modal-card').classList.remove('creator-active');editingSubjectId=null;document.getElementById('subject-error').textContent='';}
      function createSubject(event){
        if(event)event.preventDefault();const en=document.getElementById('subject-name-en').value.trim(),kh=document.getElementById('subject-name-kh').value.trim(),error=document.getElementById('subject-error');
        if(!en&&!kh){error.textContent=T('Enter a module name in English or Khmer.','សូមបញ្ចូលឈ្មោះមុខវិជ្ជាជាភាសាអង់គ្លេស ឬខ្មែរ។');return false;}
        const editing=!!editingSubjectId;
        const item={id:editingSubjectId||'custom_subject_'+Date.now()+'_'+Math.random().toString(36).slice(2,8),en,kh,icon:document.getElementById('subject-icon').value,levels:document.getElementById('subject-levels').checked,category:document.getElementById('subject-category').value==='core'?'core':'elective'};
        const updated=editing?customSubjects.map(x=>x.id===item.id?item:x):[...customSubjects,item];
        try{localStorage.setItem(CUSTOM_SUBJECT_KEY,JSON.stringify(updated));}catch(e){error.textContent=T('Could not save this module. Browser storage may be blocked or full. Open the website directly in your browser and try again.','មិនអាចរក្សាទុកមុខវិជ្ជានេះបានទេ។ ទំហំផ្ទុកអាចពេញ ឬត្រូវបានរារាំង។ សូមបើកគេហទំព័រដោយផ្ទាល់ក្នុងកម្មវិធីរុករក។');return false;}
        customSubjects=updated;SEC[item.id]=[item.en,item.kh,item.icon];if(!SECTION_IDS[item.id])SECTION_IDS[item.id]=[];
        closeSubjectCreator();refreshSubjectMenu();closeModuleMenu();selectSection(item.id);showToast(editing?T('Module saved!','បានរក្សាទុកមុខវិជ្ជា!'):T('Module created! Add your first lesson.','បានបង្កើតមុខវិជ្ជា! សូមបន្ថែមមេរៀនដំបូង។'));return false;
      }
      refreshSubjectMenu();
      Object.assign(window,{openSubjectCreator,closeSubjectCreator,createSubject,editSubject,deleteModule,refreshSubjectMenu});
      const LK='handa_bilingual_lessons_v2';let editData={},lessonId='',mode='cards',idx=0,flipped=false,matched=[],selected=null,order=[],feedback='',quizAnswers=[],quizDone=false,dragIndex=null;
      function E(v){return String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
      function km(){return document.body.classList.contains('lang-km');} function both(){return document.body.classList.contains('lang-both');} function T(en,kh){en=en||'';kh=kh||'';if(!en)return kh;if(!kh)return en;return both()?en+' / '+kh:km()?kh:en;} function term(p){return (state.activeSection==='english'&&km()&&p[0]&&p[2]?p[0]+' — '+p[2]:T(p[0],p[2]))||T('Look at the picture','មើលរូបភាព');} function meaning(p){return T(p[1],p[3])||T('No meaning added yet','មិនទាន់បានបន្ថែមអត្ថន័យ');}
      function readEdits(){try{const x=JSON.parse(localStorage.getItem(LK)||'{}');return x&&typeof x==='object'&&!Array.isArray(x)?x:{};}catch(e){return {};}}
      // Large lesson records (including images) are stored separately in IndexedDB.
      // The legacy localStorage copy is intentionally retained, never re-imported
      // after the atomic migration marker has been committed.
      editData=readEdits();
      const LEGACY_MODULE_CATALOG='__module_catalog_v1__';
      const LESSON_DB='handa_revision_lessons_v1', LESSON_STORE='lessons', MIGRATION_MARKER='__legacy_migrated__';
      let lessonDB=null, persistedLessons=new Map(), lessonStorageError=null, lessonSaveBusy=false;
      function transactionDone(tx){return new Promise((resolve,reject)=>{tx.oncomplete=resolve;tx.onabort=()=>reject(tx.error||new Error('Storage transaction aborted'));tx.onerror=()=>{};});}
      function openLessonDB(){return new Promise((resolve,reject)=>{
        let request, settled=false;
        const timer=setTimeout(()=>finish(new Error('Opening local database timed out')),6000);
        function finish(error,db){if(settled){if(db)db.close();return;}settled=true;clearTimeout(timer);if(error)reject(error);else resolve(db);}
        try{request=indexedDB.open(LESSON_DB,1);}catch(e){finish(e);return;}
        request.onupgradeneeded=()=>{if(!request.result.objectStoreNames.contains(LESSON_STORE))request.result.createObjectStore(LESSON_STORE);};
        request.onerror=()=>finish(request.error||new Error('IndexedDB unavailable'));
        request.onblocked=()=>finish(new Error('Close other tabs of the hub and reload'));
        request.onsuccess=()=>finish(null,request.result);
      });}
      async function initializeLessonStorage(){
        try{
          lessonDB=await openLessonDB();
          lessonDB.onversionchange=()=>{lessonDB.close();lessonDB=null;lessonStorageError=new Error('Database changed; reload the page');};
          // Use one read/write transaction so two tabs cannot migrate twice.
          const tx=lessonDB.transaction(LESSON_STORE,'readwrite'), done=transactionDone(tx), store=tx.objectStore(LESSON_STORE);
          const marker=store.get(MIGRATION_MARKER);
          marker.onsuccess=()=>{if(marker.result!==true){for(const [key,value] of Object.entries(editData)){if(key!==MIGRATION_MARKER)store.put(value,key);}store.put(true,MIGRATION_MARKER);}};
          await done;
          const readTx=lessonDB.transaction(LESSON_STORE,'readonly'), readDone=transactionDone(readTx), readStore=readTx.objectStore(LESSON_STORE), keys=readStore.getAllKeys(), values=readStore.getAll();
          await readDone;
          const loaded=Object.create(null);
          keys.result.forEach((key,i)=>{if(typeof key==='string'&&key!==MIGRATION_MARKER)loaded[key]=values.result[i];});
          if (loaded[LEGACY_MODULE_CATALOG]) {
            recoverLegacyCatalog(loaded[LEGACY_MODULE_CATALOG]);
            delete loaded[LEGACY_MODULE_CATALOG];
          }
          editData=loaded;persistedLessons=new Map(Object.entries(loaded));
        }catch(error){lessonStorageError=error;if(lessonDB)lessonDB.close();lessonDB=null;console.warn('Handa lesson storage unavailable:',error);}
      }
      const lessonStorageReady=initializeLessonStorage();
      function storageWarning(){return T('Lesson storage is unavailable. Existing local backup data may be shown, but new lesson changes cannot be saved. Close other hub tabs, allow browser storage and reload.','ទំហំផ្ទុកមេរៀនមិនអាចប្រើបានទេ។ អាចបង្ហាញទិន្នន័យចាស់ ប៉ុន្តែមិនអាចរក្សាទុកការកែប្រែថ្មីបានទេ។ សូមបិទផ្ទាំងផ្សេង អនុញ្ញាតការផ្ទុកទិន្នន័យ ហើយផ្ទុកទំព័រឡើងវិញ។');}
      function validLesson(d){return !!(d&&typeof d==='object'&&((typeof d.en==='string'&&d.en.trim())||(typeof d.kh==='string'&&d.kh.trim()))&&Array.isArray(d.pairs)&&d.pairs.every(p=>Array.isArray(p)&&(p.length===4||p.length===5)&&p.every(x=>typeof x==='string')));}
      function getLesson(id, section=state.activeSection, level=state.currentLevel, records=editData){
        const suffix=id.match(/^(.*)~(more|saved1|saved2|saved3)$/);
        if(suffix){
          const base=LESSONS[suffix[1]],own=records[id];if(validLesson(own))return own;
          if(!base)return null;
          if(suffix[2]==='more')return {...base,en:base.en+' — More to explore',kh:base.kh+' — ស្វែងយល់បន្ថែម',pairs:LEVEL_ADDITIONS[suffix[1]]};
          const saved=records[suffix[1]+'@'+suffix[2].slice(-1)];
          return validLesson(saved)?saved:null;
        }
        const lvl=['tech','hygiene'].includes(section)?1:normalizeLvl(level),base=LESSONS[id],own=records[id+'@'+lvl]||records[id];
        if(validLesson(own))return own;if(!base)return null;return {...base};
      }
      async function saveEdits(){
        await lessonStorageReady;
        if(!lessonDB||lessonStorageError)return false;
        try{
          const snapshot=new Map(Object.entries(editData));
          const tx=lessonDB.transaction(LESSON_STORE,'readwrite'),done=transactionDone(tx),store=tx.objectStore(LESSON_STORE);
          // Only changed records are written. Unchanged records in another tab
          // are not overwritten by this tab's snapshot.
          for(const key of persistedLessons.keys())if(!snapshot.has(key))store.delete(key);
          for(const [key,value] of snapshot)if(key!==MIGRATION_MARKER&&persistedLessons.get(key)!==value)store.put(value,key);
          await done;persistedLessons=snapshot;return true;
        }catch(error){console.warn('Handa could not save lesson:',error);return false;}
      }
      function shuffle(n){const a=Array.from({length:n},(_,i)=>i);for(let i=n-1;i>0;i--){let j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;}
      function topicIcon(id){
        const icons={parts:'🖥️',mouse:'🖱️',printer:'🖨️',safety:'🔐',keyboard:'⌨️','parts~more':'⚙️','mouse~more':'🖲️','printer~more':'📄','safety~more':'🛡️','keyboard~more':'🔤',care_daily:'🧼',care_wellbeing:'☀️',care_healthy_foods:'🥗',care_boundaries:'🤝',care_roads:'🚦',r_helmet:'🚲',en_basic:'💬',en_sentence:'📝',en_grammar:'📚',math_count:'🔢',math_add:'➕',math_multiply:'✖️'};
        const base=id.split('~')[0];return icons[id]||icons[base]||'📘';
      }
      const DELETED_TOPIC_KEY='handa_removed_topics_v1';
      let removedTopics=new Set(),undoableTopics=new Set();
      try{const saved=JSON.parse(localStorage.getItem(DELETED_TOPIC_KEY)||'[]');if(Array.isArray(saved))removedTopics=new Set(saved.filter(x=>typeof x==='string'));}catch(e){}
      function topicScope(section=state.activeSection, level=state.currentLevel){return section+'|'+(hasLevels(section)?normalizeLvl(level):'all')+'|';}
      function persistRemovedTopics(){try{localStorage.setItem(DELETED_TOPIC_KEY,JSON.stringify([...removedTopics]));return true;}catch(e){return false;}}
      function deleteTopic(id){
        const d=getLesson(id);if(!d)return;
        const key=topicScope()+id;removedTopics.add(key);undoableTopics.add(key);
        const saved=persistRemovedTopics();renderActiveStage();
        showToast(saved?T('Topic deleted','បានលុបប្រធានបទ'):T('Browser storage blocked: deletion lasts only for this session.','កម្មវិធីរុករករារាំងការរក្សាទុក៖ ការលុបមានតែសម្រាប់ពេលនេះ។'));
      }
      function restoreTopics(){
        const prefix=topicScope();for(const key of [...undoableTopics])if(key.startsWith(prefix)){removedTopics.delete(key);undoableTopics.delete(key);}
        const saved=persistRemovedTopics();renderActiveStage();
        if(!saved)showToast(T('Browser storage blocked: restoration lasts only for this session.','កម្មវិធីរុករករារាំងការរក្សាទុក៖ ការស្ដារមានតែសម្រាប់ពេលនេះ។'));
      }
      function removedCount(){const prefix=topicScope();return [...undoableTopics].filter(key=>key.startsWith(prefix)).length;}
      function allIds(section=state.activeSection, level=state.currentLevel, records=editData){
        const lev=normalizeLvl(level),unlevelled=!hasLevels(section);
        const base=section==='hygiene'?['care_daily','care_wellbeing','care_healthy_foods','care_boundaries','care_roads','r_helmet']:(SECTION_IDS[section]||[]);
        const built=base.filter(id=>!LESSONS[id].level||LESSONS[id].level===lev);
        const extras=unlevelled&&section!=='hygiene'?built.filter(id=>LEVEL_ADDITIONS[id]).map(id=>id+'~more'):[];
        const previousHealth=[...SECTION_IDS.hygiene,...SECTION_IDS.boundaries,...SECTION_IDS.road];
        const saved=unlevelled?(section==='hygiene'?previousHealth:built).flatMap(id=>[1,2,3].filter(n=>(n!==1||!built.includes(id))&&validLesson(records[id+'@'+n])).map(n=>id+'~saved'+n)):[];
        if(section==='hygiene')previousHealth.forEach(id=>{if(!built.includes(id)&&validLesson(records[id]))saved.push(id);if(validLesson(records[id+'~more']))saved.push(id+'~more');});
        const custom=Object.keys(records).filter(id=>!id.includes('@')&&!id.includes('~')&&!LESSONS[id]&&validLesson(records[id])&&(records[id].section===section||(section==='hygiene'&&['boundaries','road'].includes(records[id].section)))&&(unlevelled||!records[id].level||records[id].level===lev));
        return [...built,...extras,...saved,...custom].filter(id=>!removedTopics.has(topicScope(section,lev)+id));
      }
      function pairHasPrompt(p){return Array.isArray(p)&&!!(p[0]||p[2]||p[4]);}
      function pairHasAnswer(p){return Array.isArray(p)&&!!(p[1]||p[3]);}
      function listPairs(d,modeName){const all=modeName==='match'?(d.matchPairs===undefined?d.pairs:d.matchPairs):modeName==='drag'?(d.dragPairs===undefined?d.pairs:d.dragPairs):d.pairs;return all.filter(p=>pairHasPrompt(p)&&((modeName==='match'||modeName==='drag')?pairHasAnswer(p):modeName==='typing'?!!(p[0]||p[2]):true));}
      function cards(){return listPairs(getLesson(lessonId),mode);}
      function defaultQuestions(d){const p=d.pairs.filter(x=>pairHasPrompt(x)&&pairHasAnswer(x));if(p.length<3)return [];return p.map((x,i)=>['What matches “'+(x[0]||x[2])+'”?','តើអត្ថន័យណាត្រូវនឹង “'+(x[2]||x[0])+'”?',x[1]||x[3],x[3]||x[1],p[(i+1)%p.length][1]||p[(i+1)%p.length][3],p[(i+1)%p.length][3]||p[(i+1)%p.length][1],p[(i+2)%p.length][1]||p[(i+2)%p.length][3],p[(i+2)%p.length][3]||p[(i+2)%p.length][1],x[4]||'']);}
      function quizReady(q){if(!Array.isArray(q)||(q.length!==8&&q.length!==9))return false;return !!(q[0]||q[1]||q[8])&&[2,4,6].every(i=>!!(q[i]||q[i+1]));}
      function questions(d){return (Array.isArray(d.quiz)?d.quiz:defaultQuestions(d)).filter(quizReady);}
      function defaultBlanks(d){const pairs=(d.pairs||[]).filter(p=>pairHasPrompt(p)&&pairHasAnswer(p));const source=pairs.length?pairs:(d.matchPairs||[]).filter(p=>pairHasPrompt(p)&&pairHasAnswer(p));if(source.length)return source.map(p=>[p[1]?'____ — '+p[1]:'',p[0]||'',p[3]?'____ — '+p[3]:'',p[2]||'',p[4]||'']);return (Array.isArray(d.quiz)?d.quiz:[]).filter(q=>Array.isArray(q)&&((q[0]&&q[2])||(q[1]&&q[3]))).map(q=>[q[0]?q[0]+' ____':'',q[2]||'',q[1]?q[1]+' ____':'',q[3]||'',q[8]||'']);}
      function blankItems(d){return (Array.isArray(d.blanks)?d.blanks:defaultBlanks(d)).filter(p=>Array.isArray(p)&&((p[0]&&p[1])||(p[2]&&p[3])));}
      function availableModes(d){return [...(listPairs(d,'cards').length?['cards']:[]),...(listPairs(d,'match').length?['match']:[]),...(blankItems(d).length?['blank']:[]),...(questions(d).length?['quiz']:[])];}
      function openLesson(id){lessonId=id;state.activeModule='new_lesson';const d=getLesson(id);setMode(availableModes(d)[0]||'empty');}
      function backTopics(){state.activeModule='map';renderActiveStage();}
      function setMode(m){mode=m;idx=0;flipped=false;matched=[];selected=null;order=shuffle((m==='match'||m==='drag')?cards().length:0);feedback='';quizAnswers=[];quizDone=false;blankStatus='';blankValue='';blankOptionIndex=-1;renderActiveStage();}
      function shuffleMatches(){const total=cards().length;if(total<2)return;const previous=order.slice();let next=shuffle(total);if(next.every((value,i)=>value===previous[i]))next.push(next.shift());order=next;matched=[];selected=null;feedback='';playSound('click');renderActiveStage();}
      function moveCard(n){const total=cards().length;if(!total)return;idx=n<0?Math.max(0,idx+n):(idx+n)%total;flipped=false;renderActiveStage();}
      function flipCard(){flipped=!flipped;const el=document.getElementById('flip-inner');if(el)el.classList.toggle('is-flipped',flipped);}
      function pickItem(i){if(matched.includes(i))return;selected=i;feedback='';renderActiveStage();}
      function dropItem(i,ev){if(ev){ev.preventDefault();const data=ev.dataTransfer.getData('text/plain');if(data!=='')selected=Number(data);}if(selected===null||matched.includes(i))return;if(selected===i){matched.push(i);selected=null;feedback='good';playSound('pop');triggerKiriReaction('good');}else{feedback='try';playSound('click');triggerKiriReaction('bad');}renderActiveStage();}
      function beginDrag(i,ev){if(matched.includes(i)){ev.preventDefault();return;}selected=i;ev.dataTransfer.setData('text/plain',String(i));ev.dataTransfer.effectAllowed='move';}
      function showLines(){const area=document.getElementById('match-box'),svg=document.getElementById('match-lines');if(!area||!svg)return;const r=area.getBoundingClientRect();svg.setAttribute('viewBox',`0 0 ${r.width} ${r.height}`);svg.innerHTML=matched.map(i=>{const a=area.querySelector(`[data-left="${i}"]`),b=area.querySelector(`[data-right="${i}"]`);if(!a||!b)return '';const x=a.getBoundingClientRect(),y=b.getBoundingClientRect();return `<line x1="${x.right-r.left}" y1="${x.top+x.height/2-r.top}" x2="${y.left-r.left}" y2="${y.top+y.height/2-r.top}" stroke="#10b981" stroke-width="3"/>`;}).join('');}
      function typingTarget(p){const word=p[0]||p[2]||'',lev=state.activeSection==='tech'?1:normalizeLvl(state.currentLevel);if(lev===1)return word.trim().split(/\s+/)[0];if(lev===2)return 'I can learn about '+word.toLowerCase();return 'Today, I learned about '+word.toLowerCase()+'.';}
      function checkTyping(){const target=typingTarget(cards()[idx]),v=document.getElementById('typing-answer').value.trim(),correct=normalizeLvl(state.currentLevel)===3?v===target:v.toLocaleLowerCase()===target.toLocaleLowerCase();document.getElementById('typing-result').textContent=correct?T('Correct!','ត្រឹមត្រូវ!'):T('Try again. Check the letters and punctuation.','សូមព្យាយាមម្តងទៀត។ ពិនិត្យអក្សរ និងសញ្ញាវណ្ណយុត្តិ។');}
      function quizChoice(i){if(quizAnswers[idx]!==undefined)return;quizAnswers[idx]=i;triggerKiriReaction(i===0?'good':'bad');renderActiveStage();}
      function quizNext(){if(quizAnswers[idx]===undefined)return;if(idx===questions(getLesson(lessonId)).length-1){quizDone=true;completeIsland(lessonId);}else idx++;renderActiveStage();}
      let blankStatus='',blankValue='',blankOptionOrder=[],blankOptionIndex=-1;
      function blankOptions(d){
        const items=blankItems(d), item=items[idx], options=[{en:item[1]||'',kh:item[3]||'',correct:true}];
        const shown=x=>T(x.en,x.kh).trim().toLocaleLowerCase();
        const add=(en,kh)=>{const candidate={en:en||'',kh:kh||'',correct:false},label=shown(candidate);if(label&&!options.some(x=>shown(x)===label)&&options.length<3)options.push(candidate);};
        add(item[5],item[6]);add(item[7],item[8]);
        items.forEach((other,i)=>{if(i!==idx)add(other[1],other[3]);});
        if(options.length<2)add('Not sure yet','មិនទាន់ដឹងទេ');
        return options;
      }
      function checkBlank(i){const options=blankOptions(getLesson(lessonId));if(blankStatus==='correct'||!options[i])return;blankStatus=options[i].correct?'correct':'try';blankValue=String(i);playSound(blankStatus==='correct'?'pop':'click');triggerKiriReaction(blankStatus==='correct'?'good':'bad');renderActiveStage();}
      function moveBlank(n){const total=blankItems(getLesson(lessonId)).length;if(!total)return;idx=Math.max(0,Math.min(total-1,idx+n));blankStatus='';blankValue='';blankOptionIndex=-1;renderActiveStage();}
      let editDraft=null, editCounts=null, editorOpenSection='pairs';
      const editorKeys=['pairs','matchPairs','blanks','quiz'];
      function editLesson(id){lessonId=id||'';editDraft=null;editCounts=null;editorOpenSection='pairs';state.activeModule='edit_lesson';renderActiveStage();}
      function syncEditorDraft(){
        if(!editDraft)return;
        const en=document.getElementById('title-en'),kh=document.getElementById('title-kh');
        if(en)editDraft.en=en.value;if(kh)editDraft.kh=kh.value;
        document.querySelectorAll('[data-editor-field]').forEach(el=>{
          const key=el.dataset.editorField, row=Number(el.dataset.row), col=Number(el.dataset.col);
          if(editDraft[key]&&editDraft[key][row])editDraft[key][row][col]=el.value;
        });
      }
      function initEditorDraft(){
        if(editDraft)return;
        const d=lessonId?getLesson(lessonId):null;
        const clone=a=>a.map(row=>row.slice());
        const cloneBlanks=a=>a.map(row=>Array.from({length:9},(_,i)=>row[i]||''));
        const blank=(n,width)=>Array.from({length:n},()=>Array(width).fill(''));
        editDraft=d?{en:d.en,kh:d.kh,pairs:clone(d.pairs||[]),matchPairs:clone(d.matchPairs===undefined?(d.pairs||[]):d.matchPairs),dragPairs:clone(d.dragPairs===undefined?(d.pairs||[]):d.dragPairs),blanks:cloneBlanks(Array.isArray(d.blanks)?d.blanks:defaultBlanks(d)),quiz:clone(Array.isArray(d.quiz)?d.quiz:defaultQuestions(d))}:{en:'',kh:'',pairs:blank(1,4),matchPairs:[],dragPairs:[],blanks:[],quiz:[]};
        editCounts=Object.fromEntries(editorKeys.map(key=>[key,editDraft[key].length]));
      }
      function resizeActivity(key){
        if(!editorKeys.includes(key))return;
        syncEditorDraft();
        const el=document.getElementById('count-'+key),n=Number(el.value);
        if(!Number.isSafeInteger(n)||n<0){document.getElementById('edit-error').textContent=T('Enter a whole number of zero or more.','សូមបញ្ចូលចំនួនគត់សូន្យ ឬច្រើនជាងនេះ។');return;}
        const width=key==='quiz'?8:key==='blanks'?9:4;
        while(editDraft[key].length<n)editDraft[key].push(Array(width).fill(''));
        editCounts[key]=n;editorOpenSection=key;renderActiveStage();
      }
      let pendingImageUploads=0;
      function setImagePending(delta){pendingImageUploads=Math.max(0,pendingImageUploads+delta);const button=document.getElementById('save-lesson-button');if(button)button.disabled=pendingImageUploads>0;}
      function imageMessage(message){const box=document.getElementById('edit-error');if(box)box.textContent=message;}
      function uploadItemImage(input,key,index){
        const file=input.files&&input.files[0];if(!file||!editDraft||!editorKeys.includes(key))return;
        if(!/^image\/(png|jpeg|webp|gif)$/.test(file.type)){imageMessage(T('Choose a JPG, PNG, WebP or GIF image.','សូមជ្រើសរើសរូបភាព JPG, PNG, WebP ឬ GIF។'));input.value='';return;}
        syncEditorDraft();const draft=editDraft,row=draft[key][index],slot=key==='quiz'?8:4;
        if(!row)return;setImagePending(1);imageMessage(T('Preparing image…','កំពុងរៀបចំរូបភាព…'));
        const reader=new FileReader();
        const fail=()=>{setImagePending(-1);imageMessage(T('Could not open this image. Please try another file.','មិនអាចបើករូបភាពនេះបានទេ។ សូមសាកល្បងឯកសារផ្សេង។'));};
        reader.onerror=fail;
        reader.onload=()=>{
          const picture=new Image();picture.onerror=fail;
          picture.onload=()=>{
            try{
              const ratio=Math.min(1,900/Math.max(picture.naturalWidth,picture.naturalHeight)),canvas=document.createElement('canvas');
              canvas.width=Math.max(1,Math.round(picture.naturalWidth*ratio));canvas.height=Math.max(1,Math.round(picture.naturalHeight*ratio));
              const ctx=canvas.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(picture,0,0,canvas.width,canvas.height);
              const data=canvas.toDataURL('image/jpeg',0.72);
              if(editDraft===draft&&draft[key][index]===row){syncEditorDraft();row[slot]=data;editorOpenSection=key;setImagePending(-1);renderActiveStage();}
              else setImagePending(-1);
            }catch(e){fail();}
          };picture.src=reader.result;
        };reader.readAsDataURL(file);
      }
      function removeItemImage(key,index){if(!editDraft||!editorKeys.includes(key)||!editDraft[key][index])return;syncEditorDraft();if(key==='blanks')editDraft[key][index][4]='';else editDraft[key][index].splice(key==='quiz'?8:4,1);editorOpenSection=key;renderActiveStage();}
      function lessonImage(data,alt){return typeof data==='string'&&/^data:image\/(png|jpeg|webp|gif);base64,/i.test(data)?'<img class="lesson-image" src="'+E(data)+'" alt="'+E(alt)+'">':'';}
      function editorRender(stage){
        initEditorDraft();
        const back=lessonId?'openLesson(lessonIdForEdit())':'backTopics()';
        const editingCustomLevel=state.activeSection.startsWith('custom_subject_')&&hasLevels(state.activeSection);
        const levelNote=editingCustomLevel?'<p class="teach-note">'+T('Editing Level '+normalizeLvl(state.currentLevel)+'. Changes are saved to this level.','កំពុងកែប្រែកម្រិត '+normalizeLvl(state.currentLevel)+'។ ការកែប្រែនឹងរក្សាទុកក្នុងកម្រិតនេះ។')+'</p>':'';
        const pairLabels=[T('English word or prompt','ពាក្យ ឬសំណួរអង់គ្លេស'),T('English meaning or answer','អត្ថន័យ ឬចម្លើយអង់គ្លេស'),T('Khmer word or prompt','ពាក្យ ឬសំណួរខ្មែរ'),T('Khmer meaning or answer','អត្ថន័យ ឬចម្លើយខ្មែរ')];
        const quizLabels=[T('Question in English','សំណួរជាភាសាអង់គ្លេស'),T('Question in Khmer','សំណួរជាភាសាខ្មែរ'),T('Correct answer in English','ចម្លើយត្រឹមត្រូវជាអង់គ្លេស'),T('Correct answer in Khmer','ចម្លើយត្រឹមត្រូវជាខ្មែរ'),T('Wrong answer 1 in English','ចម្លើយខុស ១ ជាអង់គ្លេស'),T('Wrong answer 1 in Khmer','ចម្លើយខុស ១ ជាខ្មែរ'),T('Wrong answer 2 in English','ចម្លើយខុស ២ ជាអង់គ្លេស'),T('Wrong answer 2 in Khmer','ចម្លើយខុស ២ ជាខ្មែរ')];
        const blankLabels=[T('Sentence or clue in English (use ____ for the blank)','ប្រយោគ ឬតម្រុយជាអង់គ្លេស (ប្រើ ____ ជាចន្លោះ)'),T('Missing answer in English','ចម្លើយដែលបាត់ជាអង់គ្លេស'),T('Sentence or clue in Khmer (use ____ for the blank)','ប្រយោគ ឬតម្រុយជាខ្មែរ (ប្រើ ____ ជាចន្លោះ)'),T('Missing answer in Khmer','ចម្លើយដែលបាត់ជាខ្មែរ'),T('Wrong answer 1 in English (optional)','ចម្លើយខុស ១ ជាអង់គ្លេស (អាចមិនបំពេញ)'),T('Wrong answer 1 in Khmer (optional)','ចម្លើយខុស ១ ជាខ្មែរ (អាចមិនបំពេញ)'),T('Wrong answer 2 in English (optional)','ចម្លើយខុស ២ ជាអង់គ្លេស (អាចមិនបំពេញ)'),T('Wrong answer 2 in Khmer (optional)','ចម្លើយខុស ២ ជាខ្មែរ (អាចមិនបំពេញ)')];
        const labels={blanks:T('Fill in the blank','បំពេញចន្លោះ'),pairs:T('Flashcards','កាតបង្រៀន'),matchPairs:T('Line matching','ផ្គូផ្គងបន្ទាត់'),dragPairs:T('Drag and drop','អូស និងដាក់'),quiz:T('Quiz questions','សំណួរ')};
        function activity(key){
          const rowLabels=key==='quiz'?quizLabels:key==='blanks'?blankLabels:pairLabels,count=editCounts[key];
          const rows=editDraft[key].slice(0,count).map((row,i)=>{const photo=row[key==='quiz'?8:4];return '<fieldset class="editor-item"><legend>'+T('Item','ធាតុ')+' '+(i+1)+'</legend><div class="editor-grid">'+rowLabels.map((label,col)=>{const slot=key==='blanks'&&col>=4?col+1:col;return '<label class="editor-field">'+E(label)+'<input data-editor-field="'+key+'" data-row="'+i+'" data-col="'+slot+'" value="'+E(row[slot])+'"></label>';}).join('')+'</div><div class="image-upload"><label>'+T('Picture (optional)','រូបភាព (អាចមិនបន្ថែម)')+'<input type="file" accept="image/png,image/jpeg,image/webp,image/gif" onchange="uploadItemImage(this,\''+key+'\','+i+')"></label>'+(photo?lessonImage(photo,T('Selected picture','រូបភាពដែលបានជ្រើសរើស'))+'<button type="button" class="teach-btn image-remove" onclick="removeItemImage(\''+key+'\','+i+')">'+T('Remove picture','លុបរូបភាព')+'</button>':'')+'</div></fieldset>';}).join('');
          return '<details class="editor-section" '+(editorOpenSection===key?'open':'')+'><summary>'+E(labels[key])+' <span class="editor-count">'+count+'</span></summary><div class="editor-section-content"><label for="count-'+key+'">'+T('Number of items','ចំនួនធាតុ')+'</label><div class="editor-count-control"><input id="count-'+key+'" type="number" min="0" step="1" value="'+count+'"><button type="button" class="teach-btn" onclick="resizeActivity(\''+key+'\')">'+T('Apply number','អនុវត្តចំនួន')+'</button></div><p class="teach-muted">'+T('Use 0 to hide this activity. You can enter any whole number.','ប្រើ ០ ដើម្បីលាក់សកម្មភាពនេះ។ អ្នកអាចបញ្ចូលចំនួនគត់ណាមួយ។')+'</p>'+rows+'</div></details>';
        }
        stage.innerHTML='<section class="teach-shell"><button type="button" class="teach-btn" onclick="'+back+'">← '+T('Back','ត្រឡប់')+'</button><h2>'+T(lessonId?'Edit lesson':'Add lesson',lessonId?'កែប្រែមេរៀន':'បន្ថែមមេរៀន')+'</h2>'+levelNote+'<p>'+T('Add a title and fill in only the activities you want to teach. Blank items are skipped. You can add more activities later. Use English, Khmer or both.','បញ្ចូលចំណងជើង និងបំពេញតែសកម្មភាពដែលអ្នកចង់បង្រៀន។ ធាតុទទេនឹងមិនត្រូវរក្សាទុកទេ។ អ្នកអាចបន្ថែមសកម្មភាពនៅពេលក្រោយ។ ប្រើភាសាអង់គ្លេស ខ្មែរ ឬទាំងពីរ។')+'</p><form id="lesson-editor" class="teach-form" novalidate><div class="editor-grid"><label class="editor-field">'+T('Title in English (optional)','ចំណងជើងជាភាសាអង់គ្លេស (អាចមិនបំពេញ)')+'<input id="title-en" value="'+E(editDraft.en)+'"></label><label class="editor-field">'+T('Title in Khmer (optional)','ចំណងជើងជាភាសាខ្មែរ (អាចមិនបំពេញ)')+'<input id="title-kh" value="'+E(editDraft.kh)+'"></label></div>'+editorKeys.map(activity).join('')+'<p id="edit-error" class="teach-feedback teach-error" role="alert"></p><button type="button" id="save-lesson-button" class="teach-btn teach-primary">'+T('Save lesson','រក្សាទុកមេរៀន')+'</button><p class="teach-muted">'+T('Changes are saved in this browser on this device.','ការកែប្រែត្រូវបានរក្សាទុកក្នុងកម្មវិធីរុករកលើឧបករណ៍នេះ។')+'</p></form></section>';
        const editorForm=document.getElementById('lesson-editor'),saveButton=document.getElementById('save-lesson-button');
        if(editorForm)editorForm.addEventListener('submit',saveLesson);
        if(saveButton)saveButton.addEventListener('click',saveLesson);
      }
      async function saveLesson(e){
        if(e)e.preventDefault();if(lessonSaveBusy)return;if(pendingImageUploads){imageMessage(T('Please wait for your picture to finish loading.','សូមរង់ចាំរូបភាពផ្ទុករួចរាល់។'));return;}syncEditorDraft();
        let en=editDraft.en.trim(),kh=editDraft.kh.trim();if(!en&&!kh){if(km())kh='មេរៀនថ្មី';else en='New lesson';}
        const out={};for(const key of editorKeys)out[key]=editDraft[key].slice(0,editCounts[key]).map(row=>row.map(v=>v.trim())).filter(row=>row.some(Boolean));
        const lvl=normalizeLvl(state.currentLevel),id=lessonId||('custom_'+Date.now()+'_'+Math.random().toString(36).slice(2,7));
        const key=lessonStorageKey(id, lvl);
        const previous=editData[key];editData[key]={en,kh,pairs:out.pairs,matchPairs:out.matchPairs,dragPairs:editDraft.dragPairs.map(row=>row.slice()),blanks:out.blanks,quiz:out.quiz,section:state.activeSection,level:lvl};
        lessonSaveBusy=true;
        const saveButton=document.getElementById('save-lesson-button');if(saveButton)saveButton.disabled=true;
        const saved=await saveEdits();lessonSaveBusy=false;if(saveButton)saveButton.disabled=false;
        if(saved){
          editDraft=null;backTopics();
          const stage=document.getElementById('active-stage');
          const card=stage&&Array.from(stage.querySelectorAll('[data-open-lesson]')).find(el=>el.dataset.openLesson===id);
          if(card){card.classList.add('saved-lesson-highlight');card.focus({preventScroll:true});card.scrollIntoView({block:'nearest',behavior:'smooth'});}
          showToast(T('Lesson saved!','បានរក្សាទុកមេរៀន!'));
        }else{
          if(previous===undefined)delete editData[key];else editData[key]=previous;
          imageMessage(T('Could not save on this browser. Storage may be full or blocked. Your changes are still here; try fewer pictures or open the file directly on your computer.','មិនអាចរក្សាទុកក្នុងកម្មវិធីរុករកនេះបានទេ។ ទំហំអាចពេញ ឬត្រូវបានរារាំង។ ការកែប្រែនៅតែមាននៅទីនេះ។ សូមសាកល្បងកាត់បន្ថយរូបភាព ឬបើកឯកសារដោយផ្ទាល់លើកុំព្យូទ័រ។'));
        }
      }
      async function resetLesson(){if(lessonSaveBusy||!lessonId||!LESSONS[lessonId])return;if(confirm(T('Restore the original lesson? Your edits to this lesson will be removed.','ត្រឡប់ទៅមេរៀនដើម? ការកែប្រែរបស់អ្នកនឹងត្រូវលុប។'))){const id=lessonId,previous={...editData};delete editData[id+'@'+normalizeLvl(state.currentLevel)];delete editData[id];lessonSaveBusy=true;const saved=await saveEdits();lessonSaveBusy=false;if(saved)openLesson(id);else{editData=Object.assign(Object.create(null),previous);alert(storageWarning());}}}
      // A file can carry one topic, a whole module across levels, or all teacher changes.
      function lessonStorageKey(id, level) {
        const saved = id.match(/^(.*)~saved([123])$/);
        if (saved) return saved[1] + '@' + saved[2];
        return Object.hasOwn(LESSONS, id) ? id + '@' + level : id;
      }

      const builtinModules = ['english', 'maths', 'tech', 'hygiene'];
      const displayModule = id => ['boundaries', 'road'].includes(id) ? 'hygiene' : id;

      async function readLessonRecords() {
        const tx = lessonDB.transaction(LESSON_STORE, 'readonly');
        const done = transactionDone(tx);
        const store = tx.objectStore(LESSON_STORE);
        const keys = store.getAllKeys();
        const values = store.getAll();
        await done;
        const records = Object.create(null);
        keys.result.forEach((key, index) => {
          if (key !== MIGRATION_MARKER && key !== LEGACY_MODULE_CATALOG) records[key] = values.result[index];
        });
        return records;
      }

      function transferLabels(kind) {
        if (kind === 'lesson') return T('Download lesson', 'ទាញយកមេរៀន');
        if (kind === 'module') return T('Download module', 'ទាញយកមុខវិជ្ជា');
        return T('Download all', 'ទាញយកទាំងអស់');
      }

      function transferControls(scope) {
        const download = '<button type="button" class="teach-btn transfer-download" data-download="' +
          scope + '" onclick="exportLessons(this.dataset.download)">↓ ' + E(transferLabels(scope)) + '</button>';
        const upload = '<button type="button" class="teach-btn transfer-upload" onclick="chooseLessonFile()">↑ ' +
          E(T('Upload lesson', 'បញ្ចូលមេរៀនពីឯកសារ')) + '</button>';
        return '<div class="teach-actions transfer-actions">' + download + upload + '</div>';
      }

      function chooseLessonFile() {
        if (!lessonSaveBusy) document.getElementById('lesson-backup-file').click();
      }

      function makeBackup(scope, section, level, topic, records) {
        const all = scope === 'all';
        const moduleIds = all ? [...builtinModules, ...customSubjects.map(s => s.id)] : [section];
        const backup = {
          format: 'handa-revision-backup', version: 2, scope,
          customSubjects: customSubjects.filter(s => moduleIds.includes(s.id)),
          visibleModules: moduleIds.filter(id => !removedModules.has(id)),
          removedModules: all ? [...removedModules] : [],
          visibleTopics: [], removedTopics: [], lessons: Object.create(null)
        };
        if (!all) backup.section = section;
        if (scope === 'lesson') Object.assign(backup, {topic, level});
        for (const id of backup.visibleModules) {
          const levels = scope === 'lesson' ? [level] : hasLevels(id) ? [1, 2, 3] : [1];
          for (const n of levels) {
            const ids = scope === 'lesson' ? [topic] : allIds(id, n, records);
            for (const item of ids) {
              backup.visibleTopics.push(topicScope(id, n) + item);
              if (all) continue; // The stock curriculum already ships with every Hub.
              const lesson = getLesson(item, id, n, records);
              if (!validLesson(lesson)) throw new Error('Missing lesson');
              const key = lessonStorageKey(item, n);
              backup.lessons[key] = {...lesson, section: id, level: Number(key.match(/@([123])$/)?.[1] || lesson.level || n)};
            }
          }
        }
        if (all) backup.lessons = records;
        if (scope !== 'lesson') {
          backup.removedTopics = [...removedTopics].filter(key => all || key.startsWith(section + '|'));
        }
        return backup;
      }

      async function exportLessons(scope = 'all') {
        if (lessonSaveBusy) return;
        const section = state.activeSection, level = normalizeLvl(state.currentLevel), topic = lessonId;
        if (!['all', 'module', 'lesson'].includes(scope) || (scope !== 'all' && !section)) return;
        await lessonStorageReady;
        if (!lessonDB || lessonStorageError) { alert(storageWarning()); return; }
        try {
          const records = await readLessonRecords();
          const backup = makeBackup(scope, section, level, topic, records);
          const name = scope === 'lesson' ? getLesson(topic, section, level, records) : null;
          const title = name ? name.en || name.kh : SEC[section]?.[0] || SEC[section]?.[1] || '';
          const safeName = title.trim().replace(/[^\p{L}\p{M}\p{N}_-]+/gu, '-').replace(/^-+|-+$/g, '').slice(0, 65);
          const a = document.createElement('a');
          a.download = scope === 'all' ? 'handa-lesson-backup.json' : 'handa-' + scope + '-' + (safeName || scope) + '.json';
          a.href = URL.createObjectURL(new Blob([JSON.stringify(backup)], {type: 'application/json'}));
          a.addEventListener('click', event => event.stopPropagation());
          document.body.append(a);
          a.click();
          a.remove();
          setTimeout(() => URL.revokeObjectURL(a.href), 30000);
          showToast(T('Download started.', 'បានចាប់ផ្ដើមទាញយកឯកសារ។'));
        } catch (error) {
          console.warn('Could not download Hub content', error);
          alert(T('Could not download the file. Please reopen the Hub and try again.', 'មិនអាចទាញយកឯកសារបានទេ។ សូមបើកកម្មវិធីឡើងវិញ រួចសាកល្បងម្ដងទៀត។'));
        }
      }

      function validBackupSubject(x) {
        return x && typeof x.id === 'string' && /^custom_subject_[a-z0-9_]+$/.test(x.id) &&
          typeof x.en === 'string' && typeof x.kh === 'string' && (x.en.trim() || x.kh.trim()) &&
          typeof x.icon === 'string' && typeof x.levels === 'boolean' && ['core', 'elective'].includes(x.category);
      }
      function recoverLegacyCatalog(catalog) {
        // Some early installations kept this metadata next to lesson records.
        // A newer explicit value, including an empty collection, wins.
        if (!Array.isArray(catalog.subjects) || !catalog.subjects.every(validBackupSubject)) return;
        if (localStorage.getItem(CUSTOM_SUBJECT_KEY) === null) {
          localStorage.setItem(CUSTOM_SUBJECT_KEY, JSON.stringify(catalog.subjects));
          customSubjects = catalog.subjects;
          for (const s of customSubjects) {
            SEC[s.id] = [s.en, s.kh, s.icon];
            SECTION_IDS[s.id] ??= [];
          }
        }
        for (const [key, values] of [[DELETED_MODULE_KEY, catalog.removedModules], [DELETED_TOPIC_KEY, catalog.removedTopics]]) {
          if (localStorage.getItem(key) !== null || !Array.isArray(values) || !values.every(v => typeof v === 'string')) continue;
          localStorage.setItem(key, JSON.stringify(values));
          if (key === DELETED_MODULE_KEY) removedModules = new Set(values.filter(id => !moduleIsCore(id)));
          else removedTopics = new Set(values);
        }
        refreshSubjectMenu();
      }
      function validTopicId(id) {
        return typeof id === 'string' && /^[-a-zA-Z0-9_@~]+$/.test(id) &&
          ![MIGRATION_MARKER, LEGACY_MODULE_CATALOG, '__proto__', 'prototype', 'constructor'].includes(id) && !Object.hasOwn(Object.prototype, id);
      }
      function validActivityRows(rows, min, max) {
        return rows === undefined || Array.isArray(rows) && rows.every(row =>
          Array.isArray(row) && row.length >= min && row.length <= max && row.every(v => typeof v === 'string'));
      }
      function readBackup(raw) {
        const file = JSON.parse(raw);
        const modern = file?.format === 'handa-revision-backup';
        if (modern && file.version !== 2) throw new Error('Unsupported format');
        const scope = modern ? file.scope ?? 'all' : 'all';
        const records = modern ? file.lessons : file;
        const legacyCatalog = records?.[LEGACY_MODULE_CATALOG];
        const subjects = modern ? file.customSubjects : legacyCatalog?.subjects ?? [];
        if (!['all', 'module', 'lesson'].includes(scope) || !Array.isArray(subjects) ||
            !subjects.every(validBackupSubject) || !records || typeof records !== 'object' ||
            Array.isArray(records) || (!modern && !Object.keys(records).length)) throw new Error('Invalid Hub file');
        // Plain lesson-only downloads predate module headers. Preserve their original
        // module ID so later restores still match even when the module was deleted.
        const known = new Set([...Object.keys(SEC), ...subjects.map(s => s.id)]);
        if (!modern) {
          const missingParents = new Map();
          for (const record of Object.values(records)) {
            const id = record?.section;
            if (typeof id !== 'string' || !/^custom_subject_[a-z0-9_]+$/.test(id) || known.has(id)) continue;
            missingParents.set(id, missingParents.get(id) === true || Number(record.level) > 1);
          }
          let index = 0;
          for (const [id, levels] of missingParents) {
            const suffix = missingParents.size > 1 ? ' ' + (++index) : '';
            subjects.push({id, levels, en:'Recovered module' + suffix, kh:'មុខវិជ្ជាដែលបានស្ដារ' + suffix, icon:'📘', category:'elective'});
            known.add(id);
          }
        }
        const section = file.section;
        if (scope !== 'all' && (!known.has(section) || subjects.some(s => s.id !== section))) throw new Error('Invalid parent module');
        const recordsByKey = Object.create(null);
        for (const [key, d] of Object.entries(records)) {
          if (key === LEGACY_MODULE_CATALOG) continue;
          if (!validTopicId(key) || !validLesson(d) || !known.has(d.section) ||
              (scope !== 'all' && displayModule(d.section) !== section) ||
              !validActivityRows(d.matchPairs, 4, 5) || !validActivityRows(d.dragPairs, 4, 5) ||
              !validActivityRows(d.blanks, 4, 9) || !validActivityRows(d.quiz, 8, 9)) throw new Error('Invalid lesson');
          recordsByKey[key] = d;
        }
        if (scope === 'lesson' && (!validTopicId(file.topic) || ![1,2,3].includes(file.level) ||
            Object.keys(recordsByKey).length !== 1 || !Object.hasOwn(recordsByKey, lessonStorageKey(file.topic, file.level)))) throw new Error('Invalid single lesson');
        const list = (key, fallback, valid) => {
          const values = modern && Object.hasOwn(file, key) ? file[key] : fallback;
          if (!Array.isArray(values) || !values.every(valid)) throw new Error('Invalid ' + key);
          return values;
        };
        const validModule = id => known.has(id) && (scope === 'all' || id === section);
        const validVisibility = key => {
          if (typeof key !== 'string') return false;
          const [id, level, topic, extra] = key.split('|');
          return extra === undefined && validModule(id) && ['1', '2', '3', 'all'].includes(level) && validTopicId(topic);
        };
        const hiddenModules = list('removedModules', legacyCatalog?.removedModules ?? [], validModule);
        const hiddenTopics = list('removedTopics', legacyCatalog?.removedTopics ?? [], validVisibility);
        if (scope === 'lesson' && (hiddenModules.length || hiddenTopics.length)) throw new Error('Unexpected deletion settings');
        const fallbackModules = (modern || legacyCatalog ? [...builtinModules, ...subjects.map(s => s.id)] :
          [...new Set(Object.values(recordsByKey).map(d => displayModule(d.section)))]).filter(id => !hiddenModules.includes(id));
        const visibleModules = list('visibleModules', fallbackModules, validModule);
        // Old files have no visibility list. Recover the topics represented by their saved records.
        const fallbackTopics = Object.entries(recordsByKey).map(([key, d]) => {
          const id = displayModule(d.section);
          const levelled = subjects.find(s => s.id === id)?.levels ?? hasLevels(id);
          const level = Number(key.match(/@([123])$/)?.[1] || d.level || 1);
          let topic = key.replace(/@[123]$/, '');
          if (!levelled && level > 1 && /@[123]$/.test(key)) topic += '~saved' + level;
          return id + '|' + (levelled ? level : 'all') + '|' + topic;
        }).filter(key => !hiddenTopics.includes(key));
        const visibleTopics = list('visibleTopics', fallbackTopics, validVisibility);
        return {scope, section, level: file.level, topic: file.topic, subjects, records: recordsByKey,
          hiddenModules, hiddenTopics, visibleModules, visibleTopics};
      }

      function restoredVisibility(existing, visible, hidden) {
        const result = new Set(existing);
        visible.forEach(key => result.delete(key));
        hidden.forEach(key => result.add(key));
        return result;
      }

      async function importLessons(input) {
        const file = input.files[0];
        input.value = '';
        if (!file || lessonSaveBusy) return;
        lessonSaveBusy = true;
        let previousRecords, previousMetadata = [], committed = false;
        try {
          await lessonStorageReady;
          if (!lessonDB || lessonStorageError) { alert(storageWarning()); return; }
          const data = readBackup(await file.text());
          const title = data.scope === 'lesson' ? T('Restore this lesson?', 'ស្ដារមេរៀននេះឬ?') :
            data.scope === 'module' ? T('Restore this module?', 'ស្ដារមុខវិជ្ជានេះឬ?') : T('Restore this backup?', 'ស្ដារឯកសារបម្រុងនេះឬ?');
          const message = T('A matching saved copy will be updated. Other lessons are kept.', 'ច្បាប់ចម្លងដែលត្រូវគ្នានឹងត្រូវបានធ្វើបច្ចុប្បន្នភាព។ មេរៀនផ្សេងទៀតនៅរក្សាទុកដដែល។');
          if (!confirm(title + '\n\n' + file.name + '\n' + message)) return;
          const byId = new Map(customSubjects.map(s => [s.id, s]));
          for (const subject of data.subjects) {
            if (data.scope !== 'lesson' || !byId.has(subject.id)) byId.set(subject.id, subject);
          }
          const nextSubjects = [...byId.values()];
          const nextModules = restoredVisibility(removedModules, data.visibleModules, data.hiddenModules);
          for (const id of nextModules) {
            if (['english', 'maths'].includes(id) || byId.get(id)?.category === 'core') nextModules.delete(id);
          }
          const nextTopics = restoredVisibility(removedTopics, data.visibleTopics, data.hiddenTopics);
          const metadata = [[CUSTOM_SUBJECT_KEY, nextSubjects], [DELETED_MODULE_KEY, [...nextModules]],
            [DELETED_TOPIC_KEY, [...nextTopics]]];
          previousMetadata = metadata.map(([key]) => [key, localStorage.getItem(key)]);
          previousRecords = editData;
          for (const [key, value] of metadata) localStorage.setItem(key, JSON.stringify(value));
          editData = Object.assign(Object.create(null), editData, data.records);
          if (!await saveEdits()) throw new Error('Storage write failed');
          committed = true;
          customSubjects = nextSubjects;
          removedModules = nextModules;
          removedTopics = nextTopics;
          for (const s of customSubjects) {
            SEC[s.id] = [s.en, s.kh, s.icon];
            SECTION_IDS[s.id] ??= [];
          }
          undoableTopics.clear();
          refreshSubjectMenu();
          if (data.scope !== 'all') {
            closeModuleMenu();
            selectSection(data.section);
            if (data.scope === 'lesson') {
              if (hasLevels(data.section) && data.level !== 1) selectLevel(data.level, true);
              openLesson(data.topic);
            }
          } else {
            if (removedModules.has(state.activeSection)) state.activeSection = '';
            state.activeModule = 'map';
            saveState();
            updateHeaderUI();
            renderActiveStage();
          }
          showToast(T('File restored.', 'បានស្ដារឯកសាររួចរាល់។'));
        } catch (error) {
          if (previousRecords !== undefined && !committed) {
            editData = previousRecords;
            for (const [key, value] of previousMetadata) {
              try { if (value === null) localStorage.removeItem(key); else localStorage.setItem(key, value); } catch {}
            }
          }
          console.warn('Hub file could not be restored', error);
          alert(T('Could not restore this file. Choose a JSON file downloaded from the Hub and check available storage. The saved file must contain valid Hub lessons or modules.', 'មិនអាចស្ដារឯកសារនេះបានទេ។ សូមជ្រើសឯកសារ JSON ដែលបានទាញយកពីកម្មវិធីនេះ ហើយពិនិត្យទំហំទំនេរ។ ឯកសារត្រូវមានមេរៀន ឬមុខវិជ្ជាដែលអាចប្រើបានក្នុងកម្មវិធីនេះ។'));
        } finally {
          lessonSaveBusy = false;
        }
      }

      function mascot(){ return ''; }
      function revisionProgress(label, subtitle, current, total, complete){
        const progress=total?Math.max(0,Math.min(100,Math.round(complete*100/total))):0;
        return '<div class="revision-section-head"><div><h3>'+E(label)+'</h3><p>'+E(subtitle)+'</p></div><span class="revision-counter">'+current+' / '+total+'</span></div><div class="revision-progress" role="progressbar" aria-valuemin="0" aria-valuemax="'+total+'" aria-valuenow="'+complete+'"><span style="width:'+progress+'%"></span></div>';
      }
      function quizBody(d){
        const total=questions(d).length;
        if(quizDone){
          const score=quizAnswers.reduce((n,a)=>n+(a===0?1:0),0);
          return '<div class="revision-result"><div aria-hidden="true">✅</div><h3>'+T('Quiz complete','បានបញ្ចប់សំណួរ')+'</h3><div class="revision-result-score">'+score+' / '+total+'</div><p>'+T('Talk through the answers together, then try again if you like.','សូមពិភាក្សាចម្លើយជាមួយគ្នា ហើយអាចសាកល្បងម្តងទៀតបាន។')+'</p><button class="teach-btn teach-primary" onclick="setMode(\'quiz\')">'+T('Try again','ព្យាយាមម្តងទៀត')+'</button></div>';
        }
        const q=questions(d)[idx],answered=quizAnswers[idx]!==undefined,opts=idx%3===0?[1,0,2]:idx%3===1?[2,1,0]:[0,2,1];
        let result=revisionProgress(T('Quiz','សំណួរ'),T('Choose the best answer.','ជ្រើសរើសចម្លើយដែលត្រឹមត្រូវបំផុត។'),idx+1,total,idx+(answered?1:0));
        result+=lessonImage(q[8],T('Picture for the question','រូបភាពសម្រាប់សំណួរ'))+'<h3 class="revision-quiz-question">'+E(T(q[0],q[1])||T('Look at the picture','មើលរូបភាព'))+'</h3><div class="quiz-choices">';
        result+=opts.map(i=>'<button type="button" class="teach-btn '+(answered&&i===0?'quiz-correct':'')+'" '+(answered?'disabled':'')+' onclick="quizChoice('+i+')">'+E(T(q[2+i*2],q[3+i*2]))+'</button>').join('');
        result+='</div>';
        if(answered)result+='<p class="teach-feedback" role="status">'+(quizAnswers[idx]===0?T('Correct!','ត្រឹមត្រូវ!'):T('The answer is:','ចម្លើយគឺ៖')+' '+E(T(q[2],q[3])))+'</p><button class="teach-btn teach-primary" onclick="quizNext()">'+(idx===total-1?T('See result','មើលលទ្ធផល'):T('Next question','សំណួរបន្ទាប់'))+' →</button>';
        return result;
      }
      function revisionCards(p){
        const item=p[idx],front=lessonImage(item[4],T('Picture for the word','រូបភាពសម្រាប់ពាក្យ'))+'<strong>'+E(term(item))+'</strong>'+(state.activeSection==='english'?'<small>'+E(meaning(item))+'</small>':'')+'<small>'+T('Tap to reveal','ចុចដើម្បីមើលអត្ថន័យ')+'</small>';
        return revisionProgress(T('Flashcards','កាតរំលឹកមេរៀន'),T('Recall the idea, then turn the card over.','រំលឹកគំនិត រួចត្រឡប់កាត។'),idx+1,p.length,idx+1)+'<button type="button" class="flip-card" onclick="flipCard()" aria-label="'+E(T('Flip card','ត្រឡប់កាត'))+'"><span class="flip-inner '+(flipped?'is-flipped':'')+'" id="flip-inner"><span class="flip-side flip-front">'+front+'</span><span class="flip-side flip-back"><strong>'+E(meaning(item))+'</strong><small>'+T('Tap to turn back','ចុចដើម្បីត្រឡប់វិញ')+'</small></span></span></button><div class="teach-actions revision-card-actions"><button class="teach-btn" onclick="moveCard(-1)" '+(idx===0?'disabled':'')+'>← '+T('Previous','មុន')+'</button><button class="teach-btn teach-primary" onclick="moveCard(1)">'+T('Next','បន្ទាប់')+' →</button></div>';
      }
      function revisionMatching(p){
        let result=revisionProgress(T('Line matching','ផ្គូផ្គងបន្ទាត់'),T('Choose a word, then choose its meaning.','ជ្រើសរើសពាក្យ រួចជ្រើសរើសអត្ថន័យ។'),matched.length,p.length,matched.length);
        result+='<div class="teach-match" id="match-box"><svg id="match-lines" class="teach-lines" aria-hidden="true"></svg><div class="teach-col">'+p.map((x,i)=>'<button type="button" data-left="'+i+'" class="'+(matched.includes(i)?'matched':selected===i?'selected':'')+'" onclick="pickItem('+i+')">'+lessonImage(x[4],T('Picture for the item','រូបភាពសម្រាប់ធាតុ'))+E(term(x))+'</button>').join('')+'</div><div class="teach-col">'+order.map(i=>'<button type="button" data-right="'+i+'" class="'+(matched.includes(i)?'matched':'')+'" onclick="dropItem('+i+')">'+E(meaning(p[i]))+'</button>').join('')+'</div></div>';
        result+='<p class="teach-feedback revision-match-message" role="status">'+(feedback==='good'?T('Correct!','ត្រឹមត្រូវ!'):feedback==='try'?T('Try again.','សូមព្យាយាមម្តងទៀត។'):'')+' '+matched.length+' / '+p.length+'</p><div class="teach-actions"><button type="button" class="teach-btn" onclick="shuffleMatches()" '+(p.length<2?'disabled':'')+'>'+T('🔀 Shuffle','🔀 លាយលំដាប់')+'</button><button type="button" class="teach-btn" onclick="setMode(\'match\')">'+T('Start again','ចាប់ផ្តើមម្តងទៀត')+'</button></div>';
        return result;
      }
      function revisionBlank(d){
        const items=blankItems(d),item=items[idx],total=items.length,options=blankOptions(d);
        if(blankOptionIndex!==idx||blankOptionOrder.length!==options.length){blankOptionIndex=idx;blankOptionOrder=shuffle(options.length);}
        const prompt=T(item[0],item[2])||T('Complete the blank','បំពេញចន្លោះ');
        let html=revisionProgress(T('Fill in the blank','បំពេញចន្លោះ'),T('Choose the missing answer.','ជ្រើសរើសចម្លើយដែលបាត់។'),idx+1,total,idx+(blankStatus==='correct'?1:0));
        html+=lessonImage(item[4],T('Picture for the question','រូបភាពសម្រាប់សំណួរ'))+'<h3 class="revision-quiz-question">'+E(prompt)+'</h3><div class="quiz-choices" role="group" aria-label="'+E(T('Choose an answer','ជ្រើសរើសចម្លើយ'))+'">';
        html+=blankOptionOrder.map(i=>'<button type="button" class="teach-btn '+(blankStatus==='correct'&&options[i].correct?'quiz-correct':'')+'" '+(blankStatus==='correct'?'disabled':'')+' onclick="checkBlank('+i+')">'+E(T(options[i].en,options[i].kh))+'</button>').join('')+'</div>';
        if(blankStatus)html+='<p class="teach-feedback" role="status">'+(blankStatus==='correct'?T('Correct!','ត្រឹមត្រូវ!'):T('Try again.','សូមព្យាយាមម្តងទៀត។'))+'</p>';
        html+='<div class="teach-actions"><button type="button" class="teach-btn" onclick="moveBlank(-1)" '+(idx===0?'disabled':'')+'>'+T('← Previous','← មុន')+'</button><button type="button" class="teach-btn" onclick="moveBlank(1)" '+(idx===total-1?'disabled':'')+'>'+T('Next →','បន្ទាប់ →')+'</button></div>';
        return html;
      }
      function renderWelcomeQuote(){
        const stage=document.getElementById('active-stage'),menu=document.getElementById('module-menu-panel');
        if(!stage||state.activeSection)return;
        if(menu&&!menu.hidden&&!menu.classList.contains('module-closing')){stage.innerHTML='';return;}
        stage.innerHTML='<section class="welcome-quote"><div class="welcome-quote-mark" aria-hidden="true">“</div><blockquote>Every great journey begins with the courage to learn.</blockquote><p lang="km">ដំណើរដ៏អស្ចារ្យគ្រប់យ៉ាង ចាប់ផ្តើមពីភាពក្លាហានក្នុងការរៀន។</p><button type="button" class="teach-btn welcome-upload" onclick="chooseLessonFile()">↑ '+E(T('Upload module','បញ្ចូលមុខវិជ្ជាពីឯកសារ'))+'</button></section>';
      }
      function lessonRender(stage){
        if(!stage)return;
        if(state.activeSection&&(!SEC[state.activeSection]||removedModules.has(state.activeSection))){state.activeSection='';state.activeModule='map';updateHeaderUI();}
        if(!state.activeSection){renderWelcomeQuote();return;}
        if(state.activeModule==='map'){
          const ids=allIds();stage.innerHTML=`<section class="teach-shell">${mascot()}<h2>${E(T(SEC[state.activeSection][0],SEC[state.activeSection][1]))}</h2><p class="teach-muted">${T('Choose a topic to review together.','ជ្រើសរើសប្រធានបទដើម្បីរំលឹកមេរៀនជាមួយគ្នា។')}</p>${state.activeSection.startsWith('custom_subject_')&&hasLevels(state.activeSection)?`<p class="teach-note">${T('Level '+normalizeLvl(state.currentLevel)+': add or edit lessons for this level. Select another level above to manage its lessons.','កម្រិត '+normalizeLvl(state.currentLevel)+'៖ បន្ថែម ឬកែប្រែមេរៀនសម្រាប់កម្រិតនេះ។ ជ្រើសរើសកម្រិតផ្សេងខាងលើ ដើម្បីគ្រប់គ្រងមេរៀន។')}</p>`:''}<div class="teach-grid">${ids.map(id=>{const d=getLesson(id);return `<div class="topic-card-wrap"><button type="button" class="teach-card topic-open" data-open-lesson="${E(id)}"><span>${topicIcon(id)}</span><strong>${E(T(d.en,d.kh))}</strong><small>${availableModes(d).length} ${availableModes(d).length===1?T('activity','សកម្មភាព'):T('activities','សកម្មភាព')}</small></button><button type="button" class="topic-delete" data-delete-lesson="${E(id)}" aria-label="${E(T('Delete topic','លុបប្រធានបទ')+': '+T(d.en,d.kh))}" title="${E(T('Delete topic','លុបប្រធានបទ'))}">🗑️ <span>${T('Delete','លុប')}</span></button></div>`;}).join('')}</div><div class="teach-actions"><button class="teach-btn" onclick="editLesson('')">＋ ${state.activeSection.startsWith('custom_subject_')&&hasLevels(state.activeSection)?T('Add lesson to Level '+normalizeLvl(state.currentLevel),'បន្ថែមមេរៀនទៅកម្រិត '+normalizeLvl(state.currentLevel)):T('Add a lesson','បន្ថែមមេរៀន')}</button>${customSubjects.some(x=>x.id===state.activeSection)?`<button type="button" class="teach-btn" onclick="event.stopPropagation();editSubject()">✏️ ${T('Edit module','កែប្រែមុខវិជ្ជា')}</button>`:''}${!moduleIsCore(state.activeSection)?`<button type="button" class="teach-btn module-delete" onclick="deleteModule()">🗑️ ${T('Delete module','លុបមុខវិជ្ជា')}</button>`:''}${removedCount()?`<button class="teach-btn" onclick="restoreTopics()">↶ ${T('Restore deleted topics','ស្ដារប្រធានបទដែលបានលុប')} (${removedCount()})</button>`:''}</div>${transferControls('module')}${lessonStorageError?`<p class="teach-error" role="alert">${E(storageWarning())}</p>`:''}<p class="teach-muted">${T('Changes are saved in this browser on this device.','ការកែប្រែត្រូវបានរក្សាទុកក្នុងកម្មវិធីរុករកលើឧបករណ៍នេះ។')}</p></section>`;stage.querySelectorAll('[data-open-lesson]').forEach(b=>b.onclick=()=>openLesson(b.dataset.openLesson));stage.querySelectorAll('[data-delete-lesson]').forEach(b=>b.onclick=()=>deleteTopic(b.dataset.deleteLesson));return;
        }
        if(state.activeModule==='edit_lesson'){editorRender(stage);return;}
        if(state.activeModule!=='new_lesson'){state.activeModule='map';lessonRender(stage);return;}
        const d=getLesson(lessonId);if(!d){backTopics();return;}
        const p=cards(),available=availableModes(d),title=E(T(d.en,d.kh));let body='';
        if(mode==='cards')body=revisionCards(p);
        if(mode==='match')body=revisionMatching(p);
        if(mode==='blank')body=revisionBlank(d);
        if(mode==='quiz')body=quizBody(d);
        if(mode==='empty')body='<div class="teach-note">'+T('This lesson is saved. Select Edit lesson to add revision activities.','មេរៀននេះត្រូវបានរក្សាទុក។ ជ្រើសរើស កែប្រែមេរៀន ដើម្បីបន្ថែមសកម្មភាពរំលឹក។')+'</div>';
        const modes=[
          ['cards','📚',T('Flashcards','កាតរំលឹកមេរៀន'),T('Recall key ideas','រំលឹកគំនិតសំខាន់ៗ'),listPairs(d,'cards').length],
          ['match','🔗',T('Line matching','ផ្គូផ្គងបន្ទាត់'),T('Connect the pairs','ភ្ជាប់គូដែលត្រូវគ្នា'),listPairs(d,'match').length],
          ['blank','✏️',T('Fill in the blank','បំពេញចន្លោះ'),T('Recall the missing answer','រំលឹកចម្លើយដែលបាត់'),blankItems(d).length],
          ['quiz','✅',T('Quiz','សំណួរ'),T('Check understanding','ពិនិត្យការយល់ដឹង'),questions(d).length]
        ].filter(x=>available.includes(x[0]));
        const nav=modes.map(x=>'<button type="button" class="revision-nav-button '+(mode===x[0]?'is-active':'')+'" aria-pressed="'+(mode===x[0])+'" onclick="setMode(\''+x[0]+'\')"><span class="revision-nav-icon">'+x[1]+'</span><span class="revision-nav-copy"><strong>'+E(x[2])+'</strong><small>'+E(x[3])+' · '+x[4]+'</small></span></button>').join('');
        const safeNote=(lessonId==='b_touch'||lessonId==='care_boundaries')?'<p>'+T('Do not ask children to share personal experiences with the class. They can speak privately with a trusted adult.','កុំសុំឱ្យកុមារចែករំលែកបទពិសោធន៍ផ្ទាល់ខ្លួនមុខថ្នាក់។ ពួកគេអាចនិយាយជាឯកជនជាមួយមនុស្សធំដែលទុកចិត្ត។')+'</p>':'';
        stage.innerHTML='<section class="teach-shell revision-page"><div class="revision-toolbar"><button class="teach-btn" onclick="backTopics()">← '+T('All topics','ប្រធានបទទាំងអស់')+'</button><button class="teach-btn" onclick="editLesson(lessonIdForEdit())">✏️ '+T('Edit lesson','កែប្រែមេរៀន')+'</button>'+transferControls('lesson')+'</div><div class="revision-title-row"><span class="revision-title-icon" aria-hidden="true">'+topicIcon(lessonId)+'</span><div><p class="revision-eyebrow">'+T('REVISION TOPIC','ប្រធានបទរំលឹកមេរៀន')+'</p><h2>'+title+'</h2></div></div><div class="revision-tip"><span aria-hidden="true">💡</span><div><strong>'+T('Revision tip','គន្លឹះរំលឹកមេរៀន')+'</strong><p>'+T('Ask students what they remember, practise together, then check understanding with a quiz.','សួរសិស្សអំពីអ្វីដែលពួកគេចងចាំ អនុវត្តជាមួយគ្នា រួចប្រើសំណួរដើម្បីពិនិត្យការយល់ដឹង។')+'</p>'+safeNote+'</div></div>'+(nav?'<nav class="revision-nav" aria-label="'+E(T('Revision activities','សកម្មភាពរំលឹកមេរៀន'))+'">'+nav+'</nav>':'')+'<div class="revision-work">'+body+'</div></section>';
        if(mode==='match')requestAnimationFrame(showLines);
      }
      window.addEventListener('resize',showLines);
      Object.assign(window,{openLesson,backTopics,deleteTopic,restoreTopics,setMode,shuffleMatches,checkBlank,moveBlank,moveCard,flipCard,pickItem,dropItem,beginDrag,checkTyping,quizChoice,quizNext,editLesson,resizeActivity,uploadItemImage,removeItemImage,saveLesson,resetLesson,exportLessons,importLessons,chooseLessonFile,lessonIdForEdit:()=>lessonId,refreshLessonLanguage:()=>{if(document.getElementById('lab-workspace').classList.contains('hidden'))return;if(state.activeModule==='edit_lesson')syncEditorDraft();renderActiveStage();}});

      function renderActiveStage() {
        lessonRender(document.getElementById("active-stage")); return;
        const stage = document.getElementById('active-stage');
        if (!stage) return;
        const mod = state.activeModule;
        const lvl = normalizeLvl(state.currentLevel);

        if (!(state.activeSection === 'road' && mod === 'r_cross' && lvl === 3)) stopCrossingTimer();
        if (state.activeSection === 'road' && mod === 'r_cross' && lvl === 3) { renderCrossingGame(stage); return; }
        if (mod === 'map') { renderAdventureMap(stage); return; }
        if (state.activeSection === 'road' && mod === 'r_quiz') { renderSectionQuizModule(stage, 'r_quiz', 'Road Safety', 'border-amber-500', 'text-amber-900'); return; }
        if (mod === 'h_cough' && lvl === 2) { renderTruthGame(stage); return; }
        if (freshState && freshState.key === mod+':'+lvl) { renderFreshGame(stage); return; }

        if (state.activeSection === 'hygiene') {
          if (mod === 'h_quiz') { renderSectionQuizModule(stage, 'h_quiz', 'Health & Hygiene', 'border-emerald-500', 'text-emerald-900'); return; }
          if (lvl === 1) renderHygieneLevel1(stage, mod);
          else if (lvl === 2) renderHygieneLevel2(stage, mod);
          else renderHygieneLevel3(stage, mod);
          return;
        }

        if (state.activeSection === 'boundaries') {
          if (mod === 'b_touch') { renderTouchActivity(stage); return; }
          if (mod === 'b_quiz') { renderSectionQuizModule(stage, 'b_quiz', 'Personal Boundaries', 'border-indigo-500', 'text-indigo-900'); return; }
          if (lvl === 1) renderBoundariesLevel1(stage, mod);
          else if (lvl === 2) renderBoundariesLevel2(stage, mod);
          else renderBoundariesLevel3(stage, mod);
          return;
        }

        if (mod === 'parts') renderPartsModule(stage);
        else if (mod === 'mouse') renderMouseModule(stage);
        else if (mod === 'printer') renderPrinterModule(stage);
        else if (mod === 'safety') renderSafetyModule(stage);
        else if (mod === 'keyboard') renderKeyboardModule(stage);
        else if (mod === 'quiz') renderQuizModule(stage);
        else renderAdventureMap(stage);
      }

      function openTrophyModal() {
        playSound('pop');
        const modal = document.getElementById('trophy-modal');
        const grid = document.getElementById('trophy-grid');
        const sub = document.getElementById('trophy-modal-sub');
        const cards = getCurrentCards();
        const completed = getCompleted();
        const lvl = normalizeLvl(state.currentLevel);
        if (sub) sub.textContent = `${LEVEL_META[lvl].label}: ${completed.length} of ${cards.length} stars collected!`;
        if (grid) {
          grid.innerHTML = cards.map(isl => {
            const earned = completed.includes(isl.id);
            return `
              <div class="p-4 rounded-2xl border-2 text-center ${earned ? 'bg-amber-50 border-amber-400' : 'bg-slate-50 border-slate-200 opacity-60'}">
                <div class="text-3xl mb-1">${earned ? '⭐' : '☆'}</div>
                <div class="font-title font-bold text-xs text-slate-900">${isl.title}</div>
                <div class="text-[11px] font-bold mt-1 ${earned ? 'text-emerald-700' : 'text-slate-400'}">${earned ? 'Earned' : 'In Progress'}</div>
              </div>
            `;
          }).join('');
        }
        if (modal) { modal.classList.remove('hidden'); modal.classList.add('flex'); }
      }

      function closeTrophyModal() {
        playSound('click');
        const modal = document.getElementById('trophy-modal');
        if (modal) { modal.classList.add('hidden'); modal.classList.remove('flex'); }
      }

      function resetCurrentLevelProgress() {
        playSound('click');
        const lvl = normalizeLvl(state.currentLevel);
        if (state.activeSection === 'hygiene') state.completedHygieneByLevel[lvl] = [];
        else if (state.activeSection === 'boundaries') state.completedBoundariesByLevel[lvl] = [];
        else if (state.activeSection === 'road') state.completedRoadByLevel[lvl] = [];
        else { state.completedByLevel[lvl] = []; state.safetyByLevel[lvl] = []; }
        resetAllLabStates();
        saveState();
        updateHeaderUI();
        renderActiveStage();
        showToast('Current level reset!');
      }

      function resetAllProgress() {
        playSound('click');
        state = getDefaultState();
        resetAllLabStates();
        saveState();
        closeTrophyModal();
        updateHeaderUI();
        renderActiveStage();
        showToast('All stars reset!');
      }

      /* ======================================================================
         18. CONFETTI & WINDOW RESIZE / EXPORTS
         ====================================================================== */
      function launchConfetti() {
        const canvas = document.getElementById('confetti-canvas');
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        canvas.width = window.innerWidth;
        canvas.height = window.innerHeight;
        const colors = ['#FF9F1C', '#2EC4B6', '#FF595E', '#3B82F6', '#A855F7', '#FACC15'];
        const pieces = Array.from({ length: 65 }, () => ({
          x: Math.random() * canvas.width,
          y: -20 - Math.random() * 120,
          w: 8 + Math.random() * 8,
          h: 6 + Math.random() * 6,
          vx: (Math.random() - 0.5) * 4,
          vy: 2.5 + Math.random() * 4,
          color: colors[Math.floor(Math.random() * colors.length)],
          rot: Math.random() * Math.PI,
          vRot: (Math.random() - 0.5) * 0.2
        }));
        let frame = 0;
        const tick = () => {
          frame++;
          ctx.clearRect(0, 0, canvas.width, canvas.height);
          pieces.forEach(p => {
            p.x += p.vx; p.y += p.vy; p.rot += p.vRot;
            ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot);
            ctx.fillStyle = p.color; ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
            ctx.restore();
          });
          if (frame < 100) requestAnimationFrame(tick);
          else ctx.clearRect(0, 0, canvas.width, canvas.height);
        };
        requestAnimationFrame(tick);
      }

      window.addEventListener('resize', () => {
        const c = document.getElementById('confetti-canvas');
        if (c) { c.width = window.innerWidth; c.height = window.innerHeight; }
        if (lineMatchConfig) requestAnimationFrame(drawLineMatchSvg);
      });

      Object.assign(window, {
        startLab, goHome, openModule, goToNextIsland, selectSection, selectLevel,
        toggleSound, kiriEncourage, openTrophyModal, closeTrophyModal,
        resetCurrentLevelProgress, resetAllProgress,
        lmSelectLeft, lmConnectRight,
        hygL1Scrub, hygL1TapTooth, hygL1BrushStart, hygL1BrushMove, hygL1BrushEnd,
        hygL1CatchSneeze, hygL1PickFood, hygL1DragFood, hygL1DropFood, hygL1FixYard,
        hygL2RunMicro, hygL2Enamel, hygL2Airflow, hygL2BreakStage,
        hygL3SetScrubSlider, hygL3ToggleSwitch, hygL3SetAcidSlider,
        hygL3TapContainment, hygL3SetEnergySlider, hygL3ToggleFocusSwitch, hygL3ToggleTrap,
        bndL1SetDist, bndL1Consent, bndL1SelectSecret, bndL1PlaceSecret, bndL1AddHelper,
        bndL2AddPart, bndL2Flag, bndL2Bystander,
        bndL3SetComfortSlider, bndL3ToggleRespect, bndL3ToggleTrap, bndL3ToggleNetwork,
        techL3SetFan, techL3ToggleSwitch, techL3SetCopies, techL3ToggleColor, techL3RunPrint, techL3TogglePrivacy,
        popBubble, tapEgg, hatchEggDirect, onSortDragStart, onBasketDrop, toggleSortItem, placeInBin,
        l2SelectFile, l2DragFile, l2DropInFolder, l2PlaceInFolder,
        togglePrintPicture, runPrinterJob, triggerL2Shortcut,
        toggleSafetyCard, updateL2Password, checkL2Phish,
        handleBattleInput, answerQuizOption, answerSectionQuiz, updateStudentName, retakeQuiz
      });

      // Short classroom games: [question, correct answer, incorrect answer, explanation]
      const CLASS_GAMES = {
        parts: ['🖥️','Computer Parts',[
          ['Which part shows pictures?','Monitor','Keyboard','The monitor is the screen.'],['Which part helps you type?','Keyboard','Monitor','Use the keyboard for letters and numbers.'],['Which part moves the pointer?','Mouse','Printer','Move the mouse to move the pointer.']]],
        mouse: ['🖱️','Mouse Mission',[
          ['What opens a file on many computers?','Double-click','Shake the mouse','Two quick clicks can open a file.'],['How can you move an item?','Click and drag','Unplug the mouse','Hold the button while you move it.'],['Where should your hand rest?','Gently on the mouse','On the screen','Keep your hand relaxed.']]],
        printer: ['🖨️','Printing Mission',[
          ['What does a printer make?','A paper copy','A computer screen','Printers put pictures or words on paper.'],['Before printing, what should you check?','The preview','The floor','Preview helps you check your page.'],['How can you save paper?','Print only what you need','Print extra copies','Choose the number of copies carefully.']]],
        safety: ['💻','Healthy Computer Habits',[
          ['How should you sit?','Sit comfortably upright','Hunch over the screen','Relax your shoulders and sit comfortably.'],['What helps tired eyes?','Take a screen break','Keep staring','Look away and give your eyes a rest.'],['What should stay away from a keyboard?','Drinks','Clean hands','Spills can damage electronics.']]],
        keyboard: ['⌨️','Keyboard Mission',[
          ['Which key makes a space?','Space bar','Enter','The long space bar makes a space.'],['Which key removes a letter?','Backspace','Shift','Backspace removes a character.'],['Which key helps make a capital?','Shift','Space bar','Hold Shift and press a letter.']]],
        h_wash: ['🧼','Handwashing Hero',[
          ['When should you wash your hands?','After the toilet','Only when they look dirty','Wash after the toilet and before eating.'],['What helps remove germs?','Soap and clean running water','Water alone','Rub with soap, then rinse.'],['How long should you scrub?','At least 20 seconds','One second','Scrub all over your hands for 20 seconds.']]],
        h_teeth: ['🪥','Tooth Defender',[
          ['How often should you brush?','Twice a day','Once a week','Brush in the morning and before bed.'],['What helps protect teeth?','Fluoride toothpaste','Sugary drinks','Use fluoride toothpaste and brush gently.'],['What is a good everyday drink?','Safe drinking water','Sugary soft drink','Water is a tooth-friendly drink.']]],
        h_cough: ['🤧','Cough Shield',[
          ['Where should a cough go?','Into your bent elbow','Into someone’s face','Cover coughs and sneezes.'],['After using a tissue, what next?','Bin it and wash hands','Leave it on the table','Throw it away and clean your hands.'],['When you feel sick at school?','Tell a trusted adult','Keep it a secret','A trusted adult can help.']]],
        h_fuel: ['🥗','Healthy Fuel',[
          ['What should you drink when thirsty?','Safe drinking water','An energy drink','Safe water helps your body.'],['Which makes a balanced meal?','Different kinds of foods','Only sweets','Try a variety of foods.'],['Before eating, what should you do?','Wash your hands','Touch the floor','Clean hands help keep food safer.']]],
        h_mosquito: ['🦟','Mosquito Patrol',[
          ['Where can mosquitoes breed?','Standing water','A dry empty pot','Mosquitoes can lay eggs in still water.'],['What can you do with an unused water container?','Empty it','Leave rainwater inside','Empty or cover water containers.'],['Who can help with a large water container?','A trusted adult','Nobody','Ask an adult to help cover it safely.']]],
        b_bubble: ['🫧','My Space',[
          ['Everyone has a right to…','Personal space','Touch anyone anytime','People may need different amounts of space.'],['A friend steps away. What now?','Give them space','Follow closely','Notice and respect their space.'],['Can comfort with space be different?','Yes','No','Ask and respect what feels comfortable.']]],
        b_consent: ['🙋','Ask First',[
          ['Before a hug, what can you do?','Ask first','Hug without asking','Asking gives the other person a choice.'],['A friend says no. What next?','Respect their answer','Keep asking','No means stop.'],['Can someone change their mind?','Yes','No','People can change their minds.']]],
        b_redflags: ['🛑','Safe or Unsafe?',[
          ['Someone asks you to hide something scary.','Tell a trusted adult','Keep the secret','You can always ask for help.'],['Someone online asks for your address.','Do not share; tell an adult','Send it','Keep personal information private.'],['A surprise party is happy and will be shared soon.','A safe surprise','A scary secret','Unsafe secrets should be shared with a trusted adult.']]],
        b_helpers: ['🛡️','Find a Helper',[
          ['You feel unsafe. Who can help?','A trusted adult','Keep it to yourself','Tell an adult you trust.'],['Your first helper cannot help.','Tell another trusted adult','Give up','Keep telling until someone helps.'],['A friend needs help.','Listen and find an adult','Promise to keep danger secret','A trusted adult can help both of you.']]]
      };
      const TRUTH_BANK = {
        tech: [
          {facts:['A keyboard helps you type.','A monitor shows pictures.','A mouse prints paper.'], lie:2, why:'A printer makes paper copies.'},
          {facts:['A space bar makes a space.','A mouse can move the pointer.','It is safe to share every password.'], lie:2, why:'Keep passwords private.'},
          {facts:['Taking screen breaks helps your eyes.','Drinks can spill on a keyboard.','A screen break means staring longer.'], lie:2, why:'Look away from the screen for a break.'}
        ],
        hygiene: [
          {facts:['Soap helps remove germs.','Wash hands after the toilet.','One second is enough to scrub hands.'], lie:2, why:'Scrub with soap for at least 20 seconds.'},
          {facts:['Brush teeth twice a day.','Safe water is a good drink.','Mosquitoes need a dry pot to breed.'], lie:2, why:'Mosquitoes can breed in standing water.'},
          {facts:['Cover a cough with your elbow.','Tell an adult if you feel sick.','Leave used tissues on the table.'], lie:2, why:'Put used tissues in a bin and wash your hands.'}
        ],
        boundaries: [
          {facts:['You can say no to a hug.','People can change their minds.','You must hug someone who asks.'], lie:2, why:'Your choice matters. Respect a no.'},
          {facts:['You can ask a trusted adult for help.','Friends can need personal space.','You must keep scary secrets.'], lie:2, why:'Tell a trusted adult about unsafe secrets.'},
          {facts:['Ask before touching someone.','Keep your address private online.','Everyone likes the same amount of space.'], lie:2, why:'Different people may need different space.'}
        ]
      };
      let classRound = 0, classAnswered = false, classSelected = -1, useOriginalActivity = false;
      let truthRound = 0, truthAnswered = false, truthSelected = -1, truthChoices = [];
      function shuffledIndexes(n) { const a=Array.from({length:n},(_,i)=>i); for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];} return a; }
      function choiceIcon(text) {
        const t=text.toLowerCase();
        const pairs=[[/wash|soap|clean hands/, '🧼'],[/tooth|brush/, '🪥'],[/water|drink/, '💧'],[/mouse|pointer|click/, '🖱️'],[/keyboard|type|letter|space bar|backspace|shift/, '⌨️'],[/monitor|screen|pictures/, '🖥️'],[/print|paper|copies/, '🖨️'],[/adult|helper|help/, '🧑‍🏫'],[/space|away/, '🫧'],[/ask|answer|respect|choice/, '💬'],[/hug|touch/, '🙋'],[/secret|private|password|address/, '🔒'],[/cough|elbow|tissue/, '🤧'],[/food|meal|eat|sweets/, '🥗'],[/mosquito|container|pot/, '🦟'],[/sit|shoulder/, '🪑'],[/break|eyes/, '👀']];
        const found=pairs.find(([pattern])=>pattern.test(t)); return found?found[1]:'✨';
      }
      let classChoices = [0,1];
      function beginClassGame(){ classRound=0; classAnswered=false; classSelected=-1; classChoices=shuffledIndexes(2); useOriginalActivity=false; }
      function renderClassGame(stage, id) {
        const game=CLASS_GAMES[id], item=game[2][classRound];
        stage.innerHTML=`<div class="class-game"><div class="class-top"><button class="class-back" onclick="goHome()">← All activities</button><span class="class-tag">${game[0]} ${game[1]}</span><span class="class-count">${Math.min(classRound+1,3)} / 3</span></div>
        <div class="class-progress"><span style="width:${(classRound+(classAnswered?1:0))/3*100}%"></span></div>
        <div class="class-content"><div class="class-emoji">${game[0]}</div><p class="class-overline">HALO’S CLASS CHALLENGE</p><h2>${item[0]}</h2><p class="class-tip">Take turns. Pick the best answer!</p>
        <div class="class-choices">${classChoices.map(i=>`<button class="class-choice ${classAnswered?(i===0?'correct':i===classSelected?'incorrect':''):''}" onclick="chooseClassAnswer(${i})" ${classAnswered?'disabled':''}><span>${i===0&&classAnswered?'✓':choiceIcon(item[i+1])}</span>${item[i+1]}</button>`).join('')}</div>
        ${classAnswered?`<div class="class-feedback" role="status"><strong>${classSelected===0?'That’s right!':'Good try!'}</strong> ${item[3]}</div><button class="class-next" onclick="nextClassRound()">${classRound===2?'Finish & earn a star ⭐':'Next challenge →'}</button>`:''}</div>
        <div class="class-extra"><button onclick="openOriginalActivity()">Try the original activity →</button></div></div>`;
      }
      function chooseClassAnswer(i){ if(classAnswered)return; classSelected=i; classAnswered=true; playSound(i===0?'success':'click'); renderActiveStage(); }
      function nextClassRound(){ if(!classAnswered)return; if(classRound===2){completeIsland(state.activeModule); goHome(); return;} classRound++; classAnswered=false; classSelected=-1; classChoices=shuffledIndexes(2); renderActiveStage(); }
      function openOriginalActivity(){useOriginalActivity=true; renderActiveStage();}
      function openTruthGame(){truthRound=0;truthAnswered=false;truthSelected=-1;truthChoices=shuffledIndexes(3);state.activeModule='truth_game';renderActiveStage();setKiriMessage('Two truths and one lie!', 'Take turns finding the one that is not true.',true);}
      function renderTruthGame(stage){const item=TRUTH_BANK[state.activeSection][truthRound];stage.innerHTML=`<div class="class-game"><div class="class-top"><button class="class-back" onclick="goHome()">← All activities</button><span class="class-tag">🎭 Two Truths &amp; One Lie</span><span class="class-count">${truthRound+1} / 3</span></div><div class="class-progress"><span style="width:${(truthRound+(truthAnswered?1:0))/3*100}%"></span></div><div class="class-content"><div class="class-emoji">🕵️</div><p class="class-overline">SPOT THE LIE</p><h2>Which one is the lie?</h2><p class="class-tip">Two are true. Tap the one that is not!</p><div class="class-choices truth-choices">${truthChoices.map(i=>`<button class="class-choice ${truthAnswered?(i===item.lie?'correct':i===truthSelected?'incorrect':''):''}" onclick="chooseTruth(${i})" ${truthAnswered?'disabled':''}><span>${truthAnswered&&i===item.lie?'✓':'✦'}</span>${item.facts[i]}</button>`).join('')}</div>${truthAnswered?`<div class="class-feedback" role="status"><strong>${truthSelected===item.lie?'You found it!':'Good try!'}</strong> ${item.why}</div><button class="class-next" onclick="nextTruth()">${truthRound===2?'Finish & earn a star ⭐':'Next round →'}</button>`:''}</div></div>`;}
      function chooseTruth(i){if(truthAnswered)return;truthSelected=i;truthAnswered=true;playSound(i===TRUTH_BANK[state.activeSection][truthRound].lie?'success':'click');renderActiveStage();}
      function nextTruth(){if(!truthAnswered)return;if(truthRound===2){completeIsland('h_cough');goHome();return;}truthRound++;truthAnswered=false;truthSelected=-1;truthChoices=shuffledIndexes(3);renderActiveStage();}
      // Names are kept only in this browser. Each child is selected once per cycle.
      const WHEEL_KEY='handa_class_wheel_v1';
      let wheelNames=[], wheelRemaining=[], wheelRotation=0, wheelBusy=false, wheelTimer=null;
      try {const saved=JSON.parse(localStorage.getItem(WHEEL_KEY)||'[]');if(Array.isArray(saved))wheelNames=saved.filter(n=>typeof n==='string'&&n.trim());}catch(e){}
      wheelRemaining=wheelNames.map((_,i)=>i);
      const wheelColors=['#38bdf8','#fbbf24','#fb7185','#34d399','#a78bfa','#fb923c','#60a5fa','#f472b6'];
      function wheelDraw(){const c=document.getElementById('class-wheel-canvas');if(!c)return;const ctx=c.getContext('2d'), n=wheelNames.length;ctx.clearRect(0,0,400,400);if(!n){ctx.fillStyle='#e2e8f0';ctx.beginPath();ctx.arc(200,200,190,0,2*Math.PI);ctx.fill();ctx.fillStyle='#475569';ctx.font='bold 20px sans-serif';ctx.textAlign='center';ctx.fillText(T('Add names to start','បន្ថែមឈ្មោះដើម្បីចាប់ផ្តើម'),200,207);return;}
        for(let i=0;i<n;i++){const a=-Math.PI/2+i*2*Math.PI/n,b=-Math.PI/2+(i+1)*2*Math.PI/n;ctx.beginPath();ctx.moveTo(200,200);ctx.arc(200,200,190,a,b);ctx.closePath();ctx.fillStyle=wheelColors[i%wheelColors.length];ctx.fill();ctx.strokeStyle='white';ctx.lineWidth=2;ctx.stroke();if(n<=24){ctx.save();ctx.translate(200,200);ctx.rotate((a+b)/2);ctx.textAlign='right';ctx.fillStyle='#172554';ctx.font=`bold ${n>12?12:16}px sans-serif`;let name=wheelNames[i];if(name.length>17)name=name.slice(0,16)+'…';ctx.fillText(name,176,5);ctx.restore();}}
        ctx.beginPath();for(let point=0;point<10;point++){const angle=-Math.PI/2+point*Math.PI/5,radius=point%2===0?12:5.4,x=200+Math.cos(angle)*radius,y=200+Math.sin(angle)*radius;if(point===0)ctx.moveTo(x,y);else ctx.lineTo(x,y);}ctx.closePath();ctx.fillStyle='#4c1d95';ctx.fill();}
      let wheelCloseTimer = null;
      function openWheel(){playSound('click');const modal=document.getElementById('wheel-modal');clearTimeout(wheelCloseTimer);modal.classList.remove('wheel-closing');modal.hidden=false;document.getElementById('wheel-names').value=wheelNames.join('\n');document.getElementById('wheel-result').textContent='Ready to spin!';wheelDraw();document.getElementById('wheel-close').focus();}
      function clearWheelNames(){
        wheelNames=[];wheelRemaining=[];
        const names=document.getElementById('wheel-names');if(names)names.value='';
        try{localStorage.removeItem(WHEEL_KEY);}catch(e){}
        wheelDraw();
      }
      function closeWheel(){if(wheelBusy)return;const modal=document.getElementById('wheel-modal');if(modal.hidden)return;clearWheelNames();modal.classList.add('wheel-closing');clearTimeout(wheelCloseTimer);wheelCloseTimer=setTimeout(()=>{modal.hidden=true;modal.classList.remove('wheel-closing');document.getElementById('open-wheel').focus();},200);}
      document.addEventListener('keydown',event=>{if(event.key==='Escape'&&!document.getElementById('wheel-modal').hidden)closeWheel();});
      function saveWheelNames(){if(wheelBusy)return;let names=document.getElementById('wheel-names').value.split(/[\n,]+/).map(x=>x.trim()).filter(Boolean);wheelNames=names;wheelRemaining=names.map((_,i)=>i);try{localStorage.setItem(WHEEL_KEY,JSON.stringify(names));}catch(e){document.getElementById('wheel-result').textContent='Names are ready for this session, but could not be saved on this browser.';wheelDraw();return;}document.getElementById('wheel-result').textContent=names.length?`${names.length} ${names.length===1?'name':'names'} saved.`:'Add at least one name.';wheelDraw();}
      function resetWheelCycle(){if(wheelBusy)return;clearWheelNames();document.getElementById('wheel-result').textContent=T('Add names for a new round.','បន្ថែមឈ្មោះសម្រាប់ជុំថ្មី។');}
      function playWheelSpinSounds(){
        // Start audio directly from the click, then slow the ticks as the wheel slows.
        try { playSound('wheelTick'); } catch (e) {}
        for (let delay = 100; delay < 3950; delay += 90 + delay * 0.07) {
          setTimeout(() => { if (wheelBusy && state.soundOn) { try { playSound('wheelTick'); } catch (e) {} } }, Math.round(delay));
        }
      }
      function spinClassWheel(){if(wheelBusy)return;if(!wheelNames.length){document.getElementById('wheel-result').textContent='Add and save at least one name first.';return;}if(!wheelRemaining.length){wheelRemaining=wheelNames.map((_,i)=>i);document.getElementById('wheel-result').textContent='New round! Everyone can be picked again.';}
        const pick=Math.floor(Math.random()*wheelRemaining.length), winner=wheelRemaining.splice(pick,1)[0], n=wheelNames.length;
        const target=((360-((winner+0.5)*360/n))%360+360)%360, current=((wheelRotation%360)+360)%360;
        wheelRotation+=1440+((target-current+360)%360);wheelBusy=true;document.getElementById('wheel-result').textContent='Spinning…';document.getElementById('wheel-spin').disabled=true;const canvas=document.getElementById('class-wheel-canvas');canvas.style.transform=`rotate(${wheelRotation}deg)`;
        playWheelSpinSounds();
        wheelTimer=setTimeout(()=>{wheelBusy=false;document.getElementById('wheel-spin').disabled=false;document.getElementById('wheel-result').textContent=wheelNames[winner];playSound('success');},4100);
      }
      Object.assign(window,{chooseClassAnswer,nextClassRound,openOriginalActivity,openTruthGame,chooseTruth,nextTruth,openWheel,closeWheel,saveWheelNames,resetWheelCycle,spinClassWheel});

      // Purpose-built games replace repeated activities and abstract dials.
      const FRESH_GAMES = {
        'parts:3': {icon:'🛠️',title:'Computer Care Patrol',prompt:'Find the three ways to care for a computer.',mode:'collect',tiles:['🧹 Keep vents clear','🥤 Place drinks nearby','🖐️ Use clean, dry hands','🔌 Ask an adult about damaged cables','🌧️ Leave it in the rain'],answer:[0,2,3],tip:'Keep the computer dry and ask an adult about damaged equipment.'},
        'b_bubble:3': {icon:'🧭',title:'Respect the Space',prompt:'Help HALO solve each situation.',mode:'sequence',rounds:[
          {q:'A friend moves away when you stand close. What can you do?',choices:['Give them more room','Move closer','Ignore them'],answer:0,tip:'Notice and respect when someone needs space.'},
          {q:'You want to borrow a friend’s things. What should you do?',choices:['Take them quietly','Ask first','Hide them'],answer:1,tip:'Ask before using someone else’s things.'},
          {q:'Someone keeps touching you after you say stop. What next?',choices:['Tell a trusted adult','Keep it secret','Say nothing'],answer:0,tip:'Tell a trusted adult who can help.'}]},
        'h_teeth:2': {icon:'🦷',title:'Tooth-Care Detective',prompt:'Help HALO make three healthy choices.',mode:'sequence',rounds:[
          {q:'It is bedtime. What helps protect teeth?',choices:['Brush with fluoride toothpaste','Eat more sweets','Skip brushing'],answer:0,tip:'Brush teeth twice a day with fluoride toothpaste.'},
          {q:'What is a good everyday drink for teeth?',choices:['Sugary soft drink','Safe drinking water','A sweet energy drink'],answer:1,tip:'Choose safe water often.'},
          {q:'You have a toothache. Who can help?',choices:['A trusted adult or dental professional','Nobody','Keep it secret'],answer:0,tip:'Tell a trusted adult if your tooth hurts.'}]},
        'parts:2': {icon:'🧩',title:'Build the Computer',prompt:'Choose the right part for each job.',mode:'sequence',rounds:[
          {q:'Which part carries out instructions?', choices:['🧠 CPU','💾 Storage','🎨 Graphics'],answer:0,tip:'The CPU processes instructions.'},
          {q:'Which part keeps files when the computer is off?',choices:['⚡ RAM','💾 Storage','🧠 CPU'],answer:1,tip:'Storage keeps saved files.'},
          {q:'Which part temporarily holds work in use?',choices:['💾 Storage','⚡ RAM','🖨️ Printer'],answer:1,tip:'RAM holds information while programs run.'},
          {q:'Which part helps make graphics?',choices:['🎨 Graphics processor','🖨️ Printer','🖱️ Mouse'],answer:0,tip:'The graphics processor helps create images.'}]},
        'keyboard:2': {icon:'🔤',title:'Word Builder',prompt:'Build the computer word in the right order.',mode:'order',tiles:['M','O','U','S','E'],clue:'🖱️ What moves the pointer?',answer:[0,1,2,3,4],tip:'A mouse moves the pointer.'},
        'keyboard:3': {icon:'📝',title:'Sentence Detective',prompt:'Find the correctly written sentence.',mode:'sequence',rounds:[
          {q:'Which sentence starts correctly?',choices:['i can type.','I can type.','i can type'],answer:1,tip:'Start a sentence with a capital letter.'},
          {q:'Which question is complete?',choices:['Can you help?','Can you help','can you help.'],answer:0,tip:'A question ends with a question mark.'},
          {q:'Which sentence has spaces and a full stop?',choices:['Icanread.','I can read','I can read.'],answer:2,tip:'Use spaces between words and end with a full stop.'}]},
        'h_wash:3': {icon:'🧼',title:'Handwashing Steps',prompt:'Put the steps in the right order.',mode:'order',tiles:['Rinse','Use soap','Wet hands','Scrub all over','Dry hands'],clue:'Tap each step, from first to last.',answer:[2,1,3,0,4],tip:'Scrub with soap for at least 20 seconds, then rinse and dry.'},
        'h_teeth:3': {icon:'🦷',title:'Tooth Protector',prompt:'Choose every habit that helps protect teeth.',mode:'collect',tiles:['🪥 Brush twice daily','🥤 Sip sugary drinks often','💧 Drink safe water','🧴 Use fluoride toothpaste','🍬 Eat sweets all day'],answer:[0,2,3],tip:'Brush with fluoride toothpaste and choose water often.'},
        'h_fuel:3': {icon:'🍱',title:'Build a Balanced Lunch',prompt:'Choose one food from each group, plus a drink.',mode:'collect',tiles:['🍚 Rice','🥬 Vegetables','🥚 Egg or beans','💧 Safe water','🥤 Soft drink','🍬 Sweets only'],answer:[0,1,2,3],tip:'A varied lunch can include grains, vegetables, protein and safe water.'}
      };
      Object.assign(FRESH_GAMES, {
        'r_cross:1':{icon:'🚶',title:'Crossing Quest',prompt:'Put the crossing steps in order.',mode:'order',tiles:['👂 Listen','🛑 Stop','👀 Look both ways','🚶 Cross when clear'],answer:[1,2,0,3],clue:'Tap the steps in order.',tip:'Stop, look both ways and listen. Cross when it is safe.'},
        'r_cross:2':{icon:'🚸',title:'Safe Crossing Detective',prompt:'Help HALO cross safely.',mode:'sequence',rounds:[{q:'Where should you cross when available?',choices:['🚸 A safe crossing','🚗 Between parked cars','🏃 Anywhere without looking'],answer:0,tip:'Use a safe crossing when one is available.'},{q:'Traffic is still moving. What should you do?',choices:['✋ Wait in a safe place','🏃 Run across','📱 Look at a phone'],answer:0,tip:'Wait and keep checking traffic.'},{q:'A vehicle stops. What should you check?',choices:['👀 Other lanes and directions','🙈 Close your eyes','🚗 Stand behind the vehicle'],answer:0,tip:'Check both ways and all lanes before crossing.'}]},
        'r_cross:3':{icon:'🚦',title:'Crossing Adventure',prompt:'Help HALO cross the road.',mode:'collect',tiles:['🚸 Use a safe crossing','👀 Check both ways','👂 Listen for traffic','📱 Look at a phone while crossing','🚗 Walk out between parked cars'],answer:[0,1,2],tip:'Stay alert and use a safe crossing when available.'},
        'r_helmet:1':{icon:'🪖',title:'Helmet Hero',prompt:'Help HALO get ready for a ride.',mode:'collect',tiles:['🪖 Wear a helmet','✅ Fasten the strap','👑 Wear a paper crown','🩴 Wear a shoe on your head'],answer:[0,1],tip:'Wear a properly fitted helmet and fasten the strap.'},
        'r_helmet:2':{icon:'🛵',title:'Helmet Check',prompt:'Pick the right safety checks.',mode:'sequence',rounds:[{q:'How should a helmet fit?',choices:['🪖 Snugly on the head','🎩 Loose and falling off','👜 Carried in a bag'],answer:0,tip:'A helmet should fit snugly.'},{q:'What should you do with the strap?',choices:['✅ Fasten it under the chin','❌ Leave it undone','🎀 Tie it to a bag'],answer:0,tip:'Fasten the chin strap.'},{q:'When is the helmet needed?',choices:['🛵 Before the ride starts','🏁 Only after arriving','📸 Only for a photo'],answer:0,tip:'Put your helmet on before riding.'}]},
        'r_helmet:3':{icon:'🔧',title:'Helmet Inspection',prompt:'Choose three good helmet habits.',mode:'collect',tiles:['🪖 Choose the right size','✅ Fasten the chin strap','👨‍🏫 Ask an adult to check the fit','🎒 Carry it instead of wearing it','❌ Leave the strap loose'],answer:[0,1,2],tip:'Ask a trusted adult to help check that your helmet fits.'},
        'r_signs:1':{icon:'🚦',title:'Traffic Light Game',prompt:'Choose the safer action.',mode:'sequence',rounds:[{q:'A red pedestrian signal means…',choices:['🛑 Wait','🏃 Run into traffic','🙈 Close your eyes'],answer:0,tip:'Wait in a safe place.'},{q:'A green pedestrian signal appears. What now?',choices:['👀 Check traffic before crossing','📱 Look at your phone','🏃 Run without looking'],answer:0,tip:'Still check for turning vehicles before crossing.'},{q:'Where is safer to wait?',choices:['🚶 Back from the road edge','🚗 In the traffic lane','🛵 Behind a moving vehicle'],answer:0,tip:'Wait back from the edge.'}]},
        'r_signs:2':{icon:'🛑',title:'Traffic Signal Sort',prompt:'Choose the safe actions.',mode:'collect',tiles:['🛑 Wait at a red signal','👀 Check traffic at a green signal','🚸 Look for a crossing','🙈 Cross with eyes closed','📱 Text while crossing'],answer:[0,1,2],tip:'Signals help, but always check the road.'},
        'r_signs:3':{icon:'🚸',title:'Roadside Challenge',prompt:'Help HALO make careful choices.',mode:'sequence',rounds:[{q:'A ball rolls onto the road. What should you do?',choices:['✋ Stop and ask an adult for help','🏃 Run after it','🙈 Ignore traffic'],answer:0,tip:'Never run into traffic after an object.'},{q:'A car blocks your view at the crossing. What is safest?',choices:['👨‍🏫 Ask an adult for help','🏃 Dash out','📱 Keep looking at a phone'],answer:0,tip:'A clear view is important. Ask for help.'},{q:'A light changes while you cross. What should you do?',choices:['🚶 Keep moving to a safe side','🛑 Stop in the road','↩️ Run back suddenly'],answer:0,tip:'Keep moving to a safe place and watch for traffic.'}]},
        'h_sun:1':{icon:'☀️',title:'Dress HALO for the Sun',prompt:'Choose three things that help protect HALO.',mode:'collect',tiles:['👒 A wide-brimmed hat','🧴 Sunscreen','🌳 Shade','🍬 Sweets','🧸 A toy'],answer:[0,1,2],tip:'Wear a hat, use sunscreen and play in the shade.'},
        'h_sun:2':{icon:'🧴',title:'Sun Safety Detective',prompt:'Help HALO get ready to play outside.',mode:'sequence',rounds:[{q:'Which hat protects your face, ears and neck?',choices:['👒 A wide-brimmed hat','🎩 A paper crown','🙈 No hat'],answer:0,tip:'A wide-brimmed hat provides more cover.'},{q:'What can protect uncovered skin?',choices:['🧴 Broad-spectrum sunscreen','🧸 A toy','💧 A drink alone'],answer:0,tip:'Use sunscreen on skin not covered by clothing.'},{q:'Where can HALO take a break outside?',choices:['🌳 In the shade','☀️ In direct sun all day','🚗 On the road'],answer:0,tip:'Take breaks in the shade.'}]},
        'h_sun:3':{icon:'🌤️',title:'Plan a Sun-Safe Day',prompt:'Choose ways to protect HALO outside.',mode:'collect',tiles:['👒 Wide-brimmed hat','👕 Clothing that covers skin','🧴 Broad-spectrum sunscreen','🌳 Take shade breaks','☀️ Stay in direct sun all day'],answer:[0,1,2,3],tip:'Use shade, clothing, a hat and sunscreen together.'}
      });

      let freshState=null;
      function initFreshGame(id,lvl){ const data=FRESH_GAMES[id+':'+lvl]; freshState=data?{key:id+':'+lvl, data, picked:[],round:0,feedback:'',error:false,done:false,choiceOrder:shuffledIndexes(data.mode==='order'||data.mode==='collect'?data.tiles.length:data.rounds[0].choices.length)}:null; }
      function renderFreshGame(stage){
        const f=freshState,d=f.data;let body='';
        if(d.mode==='sequence'){const round=d.rounds[Math.min(f.round,d.rounds.length-1)];body=`<div class="fresh-clue">${round.q}</div><div class="fresh-grid">${f.choiceOrder.map(i=>`<button class="fresh-tile" onclick="freshChoose(${i})" ${f.done?'disabled':''}>${round.choices[i]}</button>`).join('')}</div>`;}
        else {body=`<div class="fresh-clue">${d.clue||'Tap the helpful choices.'}</div>${d.mode==='order'?`<div class="fresh-slots" aria-label="Your sequence">${d.answer.map((_,i)=>`<div class="fresh-slot">${f.picked[i]===undefined?'?':d.tiles[f.picked[i]]}</div>`).join('')}</div>`:''}<div class="fresh-grid">${f.choiceOrder.map(i=>`<button class="fresh-tile ${f.picked.includes(i)?'fresh-picked':''}" onclick="freshChoose(${i})" ${f.picked.includes(i)||f.done?'disabled':''}>${d.tiles[i]}</button>`).join('')}</div>`;}
        const count=d.mode==='sequence'?f.round:d.answer.length&&f.picked.length,total=d.mode==='sequence'?d.rounds.length:d.answer.length;
        stage.innerHTML=`<div class="fresh-game"><div class="fresh-header"><button class="fresh-back" onclick="goHome()">← All activities</button><div class="fresh-counter">⭐ ${count} / ${total}</div></div><div class="fresh-body"><div class="fresh-icon">${d.icon}</div><h2>${d.title}</h2><p>${d.prompt}</p><div class="fresh-bar"><span style="width:${count/total*100}%"></span></div>${body}<div class="fresh-feedback ${f.error?'fresh-error':''}" role="status">${f.done?'🎉 Great work! '+(d.tip || d.rounds?.[d.rounds.length-1]?.tip || ''):f.feedback||'Tap a tile to play.'}</div>${f.done?'<button class="fresh-next" onclick="goHome()">Back to islands →</button>':(d.mode==='order'&&f.picked.length?'<button class="fresh-reset" onclick="freshReset()">↶ Start again</button>':'')}</div></div>`;
      }
      function freshChoose(i){const f=freshState;if(!f||f.done)return;const d=f.data;
        if(d.mode==='sequence'){const round=d.rounds[f.round];if(i!==round.answer){f.error=true;f.feedback='Not quite. Try another part!';playSound('click');}else{f.error=false;f.feedback='✓ '+round.tip;f.round++;playSound('pop');if(f.round===d.rounds.length){f.done=true;completeIsland(state.activeModule);}else f.choiceOrder=shuffledIndexes(d.rounds[f.round].choices.length);}}
        else if(d.mode==='order'){if(i!==d.answer[f.picked.length]){f.error=true;f.feedback='Try another tile!';playSound('click');}else{f.error=false;f.feedback='✓ Good choice!';f.picked.push(i);playSound('pop');if(f.picked.length===d.answer.length){f.done=true;completeIsland(state.activeModule);}}}
        else {if(!d.answer.includes(i)){f.error=true;f.feedback='That one does not belong here. Try again!';playSound('click');}else{f.error=false;f.feedback='✓ Good choice!';f.picked.push(i);playSound('pop');if(f.picked.length===d.answer.length){f.done=true;completeIsland(state.activeModule);}}}
        renderActiveStage();
      }
      function freshReset(){if(!freshState)return;freshState.picked=[];freshState.feedback='';freshState.error=false;renderActiveStage();}
      Object.assign(window,{freshChoose,freshReset});

      // A fictional, classroom-friendly conversation; children are never asked to disclose personal experiences.
      const TOUCH_SCENARIOS = {
        1: [
          {speaker:'boy',say:'My body belongs to me.',q:'Which areas are private and normally covered by underwear?',choices:['The parts covered by underwear','Your hands and elbows'],correct:0,tip:'The parts covered by underwear are private. A caregiver or doctor may help for health or hygiene and should explain.'},
          {speaker:'girl',say:'I can say no to a hug.',q:'Someone tries to touch the private parts under your underwear. What can you do?',choices:['Keep it secret','Move away if safe and tell a trusted adult'],correct:1,tip:'Tell a trusted adult. It is not your fault, even if you could not say no.'},
          {speaker:'boy',say:'My private parts are private.',q:'Someone asks to see the parts covered by your underwear. What can you do?',choices:['Keep it a secret','Tell a trusted adult'],correct:1,tip:'Your private parts are private. Tell a trusted adult who can help.'},
          {speaker:'girl',say:'I can ask for help.',q:'If a touch makes you uncomfortable, what can you do?',choices:['Tell a trusted adult','Keep it to yourself forever'],correct:0,tip:'If it is safe, move away and tell a trusted adult. It is never your fault.'}
        ],
        2: [
          {speaker:'girl',say:'It is okay to change my mind.',q:'Someone asks you to touch the private parts under their underwear. What can you do?',choices:['Say no if safe and tell a trusted adult','Keep it secret and do what they ask'],correct:0,tip:'You can tell a trusted adult, even if you could not say no. It is never your fault.'},
          {speaker:'boy',say:'A familiar person must respect my boundaries too.',q:'A relative wants a hug, but you do not. What can you choose?',choices:['Say no or offer a wave','You must give a hug'],correct:0,tip:'You can say no to a hug, even with someone you know.'},
          {speaker:'girl',say:'Unsafe secrets should not be kept.',q:'Someone asks you to keep an uncomfortable touch secret. What should you do?',choices:['Tell a trusted adult','Keep the secret forever'],correct:0,tip:'Tell a trusted adult, even if someone says to keep it secret.'},
          {speaker:'boy',say:'Helpers can care for our health.',q:'A doctor needs to check a private area for health. What can you do?',choices:['Ask questions and have a trusted adult support you','You must keep any worry secret'],correct:0,tip:'A doctor or caregiver may need to help for health or hygiene. They should explain; you can ask questions or tell a trusted adult if worried.'}
        ],
        3: [
          {speaker:'boy',say:'I can look for a safe helper.',q:'Someone touches the private parts under your underwear and says not to tell. What can you do?',choices:['Move away if safe and tell a trusted adult','Stay quiet and blame yourself'],correct:0,tip:'If possible, move to safety and tell a trusted adult. It is not your fault.'},
          {speaker:'girl',say:'I can keep asking for help.',q:'You tell an adult about a worry, but they do not help. What next?',choices:['Tell another trusted adult','Give up asking for help'],correct:0,tip:'Keep telling trusted adults until someone helps you.'},
          {speaker:'boy',say:'A friend can listen and help.',q:'A friend tells you about an unwanted touch. How can you help?',choices:['Listen and help them tell a trusted adult','Promise to hide it from every adult'],correct:0,tip:'Listen kindly. Help your friend talk to a trusted adult.'},
          {speaker:'girl',say:'An unsafe touch is never my fault.',q:'Someone touches private parts or asks you to touch theirs. Who is responsible?',choices:['The person who did it, not the child','The child, if they did not say no'],correct:0,tip:'It is never the child’s fault, even if they could not say no, froze, or knew the person.'}
        ]
      };
      let touchStep=0, touchAnswered=null, touchDone=false, touchStarted=false, touchPending=null;
      function resetTouchActivity(){touchStep=0;touchAnswered=null;touchDone=false;touchStarted=false;touchPending=null;}
      function touchAvatar(which,active){
        const boy=which==='boy', shirt=boy?'#3b82f6':'#a855f7', dark=boy?'#1e40af':'#7e22ce';
        const hair=boy?'<path d="M33 51c-3-26 8-39 27-39s30 14 27 39c-4-10-8-17-12-21-12 8-24 9-42 8z" fill="#252334"/>':'<path d="M29 79V50c0-24 10-38 31-38S91 26 91 50v29l-11 5-5-19H45l-5 19z" fill="#252334"/><path d="M34 47c0-19 9-30 26-30 18 0 26 10 26 30-7-5-13-11-16-18-9 9-22 14-36 14z" fill="#252334"/>';
        return `<div class="touch-character ${active?'touch-character-active':''}" aria-label="${boy?'Boy':'Girl'} avatar"><svg viewBox="0 0 120 190" role="img" aria-hidden="true"><ellipse cx="60" cy="181" rx="35" ry="5" fill="#ddd6fe"/>${hair}<rect x="51" y="70" width="18" height="14" rx="7" fill="#c78963"/><path d="M29 93q-11 6-16 28l8 3 12-20M91 93q11 6 16 28l-8 3-12-20" fill="#dba47f" stroke="#bd805c" stroke-width="2"/><path d="M37 86q11-8 23-8t23 8l9 36H28z" fill="${shirt}" stroke="${dark}" stroke-width="2"/><path d="M49 80q11 10 22 0" fill="none" stroke="#fff" stroke-width="4"/><path d="M34 122h52l-4 35H63l-3-23-3 23H38z" fill="#334e75"/><path d="M39 157h17v15H39zM64 157h17v15H64z" fill="#cb916d"/><path d="M36 170h21v7H31q0-5 5-7M63 170h21q5 2 5 7H63z" fill="#334155"/><ellipse cx="60" cy="49" rx="25" ry="28" fill="#dba47f"/>${hair}<ellipse cx="50" cy="50" rx="2.5" ry="3" fill="#27304a"/><ellipse cx="70" cy="50" rx="2.5" ry="3" fill="#27304a"/><path d="M52 63q8 6 16 0" fill="none" stroke="#8b4934" stroke-width="2.4" stroke-linecap="round"/><circle cx="42" cy="59" r="3" fill="#df8b80" opacity=".55"/><circle cx="78" cy="59" r="3" fill="#df8b80" opacity=".55"/><circle cx="50" cy="49" r=".7" fill="white"/><circle cx="70" cy="49" r=".7" fill="white"/></svg><span>${boy?'Boy':'Girl'}</span></div>`;
      }
      function renderTouchActivity(stage){
        const scenarios=TOUCH_SCENARIOS[normalizeLvl(state.currentLevel)], item=scenarios[Math.min(touchStep,scenarios.length-1)];
        const dialogue=touchDone?'You deserve to feel safe and heard.':touchStarted?item.say:'Your body belongs to you.';
        let content='';
        if(!touchStarted){content=`<h2>Good touch, bad touch &amp; your choice</h2><p class="touch-copy">Join our two friends to learn about touch, privacy and asking for help.</p><div class="touch-note">You do not need to share a personal story with the class.</div><button class="touch-next" type="button" onclick="startTouchActivity()">Start activity →</button>`;}
        else if(touchDone){content=`<div class="touch-finish-icon">⭐</div><h2>You did it!</h2><p class="touch-copy">Your body belongs to you. If something worries you, tell a trusted adult. Keep telling until someone helps.</p><div class="touch-note">A touch can feel confusing or pleasant and still be unsafe. It is never your fault.</div><div class="touch-buttons"><button class="touch-next" type="button" onclick="goToNextIsland('b_touch')">Next island →</button><button class="touch-secondary" type="button" onclick="restartTouchActivity()">Play again</button></div>`;}
        else {content=`<div class="touch-count">Situation ${touchStep+1} of ${scenarios.length}</div><h2>${item.q}</h2><p class="touch-instruction">Drag an answer into the box, or tap an answer and tap the box.</p><div class="touch-options">${item.choices.map((choice,i)=>`<button type="button" draggable="${touchAnswered===null}" ondragstart="touchDragStart(event,${i})" class="touch-option ${touchPending===i?'touch-selected':''} ${touchAnswered!==null?(i===item.correct?'touch-correct':i===touchAnswered?'touch-incorrect':''):''}" onclick="selectTouchChoice(${i})" ${touchAnswered!==null?'disabled':''}><span aria-hidden="true">☰</span> ${choice}</button>`).join('')}</div>${touchAnswered===null?`<button type="button" class="touch-drop" ondragover="event.preventDefault()" ondrop="dropTouchChoice(event)" onclick="submitTouchChoice()">${touchPending===null?'⬇ Drop your answer here':'✓ Tap here to place your answer'}</button>`:''}${touchAnswered!==null?`<div class="touch-feedback" role="status"><strong>${touchAnswered===item.correct?'That’s right.':'Let’s learn together.'}</strong> ${item.tip}</div><button type="button" class="touch-next" onclick="nextTouch()">${touchStep===scenarios.length-1?'Finish activity ⭐':'Next situation →'}</button>`:''}`;}
        stage.innerHTML=`<div class="touch-shell"><div class="touch-top"><button type="button" class="touch-back" onclick="goHome()">← All activities</button><span>🛡️ Personal Boundaries</span></div><div class="touch-progress"><span style="width:${touchDone?100:touchStarted?(touchStep/scenarios.length)*100:0}%"></span></div><div class="touch-layout"><div class="touch-friends"><div class="touch-avatars">${touchAvatar('boy',!touchStarted||touchDone||item.speaker==='boy')}${touchAvatar('girl',!touchStarted||touchDone||item.speaker==='girl')}</div><div class="touch-speech">“${dialogue}”</div><p class="touch-helper">Two friends, one important lesson.</p></div><div class="touch-content">${content}</div></div></div>`;
      }
      function startTouchActivity(){touchStarted=true;renderActiveStage();}
      function selectTouchChoice(i){if(touchAnswered!==null)return;touchPending=i;renderActiveStage();}
      function touchDragStart(event,i){touchPending=i;event.dataTransfer.setData('text/plain',String(i));event.dataTransfer.effectAllowed='move';}
      function dropTouchChoice(event){event.preventDefault();const raw=event.dataTransfer.getData('text/plain');if(raw==='')return;const i=Number(raw);const choices=TOUCH_SCENARIOS[normalizeLvl(state.currentLevel)][touchStep].choices;if(Number.isInteger(i)&&i>=0&&i<choices.length)answerTouch(i);}
      function submitTouchChoice(){if(touchPending!==null)answerTouch(touchPending);}
      function answerTouch(i){if(touchAnswered!==null||touchDone)return;touchAnswered=i;playSound('pop');renderActiveStage();}
      function nextTouch(){if(touchAnswered===null)return;const scenarios=TOUCH_SCENARIOS[normalizeLvl(state.currentLevel)];if(touchStep===scenarios.length-1){touchDone=true;completeIsland('b_touch');}else{touchStep++;touchAnswered=null;touchPending=null;}renderActiveStage();}
      function restartTouchActivity(){resetTouchActivity();touchStarted=true;renderActiveStage();}
      Object.assign(window,{startTouchActivity,answerTouch,nextTouch,restartTouchActivity,selectTouchChoice,touchDragStart,dropTouchChoice,submitTouchChoice});


      let moduleCloseTimer=null;
      function closeModuleMenu(){const creator=document.getElementById('subject-creator');if(creator&&!creator.hidden)closeSubjectCreator();const panel=document.getElementById('module-menu-panel'), button=document.getElementById('module-menu-button');button.setAttribute('aria-expanded','false');if(panel.hidden)return;panel.classList.add('module-closing');clearTimeout(moduleCloseTimer);moduleCloseTimer=setTimeout(()=>{panel.hidden=true;panel.classList.remove('module-closing');if(!state.activeSection)renderWelcomeQuote();},200);}
      function toggleModuleMenu(){playSound('click');refreshSubjectMenu();const panel=document.getElementById('module-menu-panel'), button=document.getElementById('module-menu-button');if(!panel.hidden&&!panel.classList.contains('module-closing')){closeModuleMenu();return;}clearTimeout(moduleCloseTimer);panel.classList.remove('module-closing');panel.hidden=false;if(!state.activeSection){const stage=document.getElementById('active-stage');if(stage)stage.innerHTML='';}button.setAttribute('aria-expanded','true');panel.querySelectorAll('[data-section]').forEach(el=>el.setAttribute('aria-current',String(el.getAttribute('data-section')===state.activeSection)));}
      function chooseMenuModule(section){closeModuleMenu();selectSection(section);}
      function returnToLanding(){undoableTopics.clear();closeModuleMenu();state.activeModule='map';saveState();document.getElementById('lab-workspace').classList.add('hidden');document.getElementById('landing-screen').classList.remove('hidden');document.getElementById('landing-screen').scrollIntoView({block:'start'});}
      document.addEventListener('click',e=>{const wrap=document.getElementById('module-menu-wrap');if(wrap&&!wrap.contains(e.target))closeModuleMenu();});
      document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!document.getElementById('module-menu-panel').hidden){closeModuleMenu();document.getElementById('module-menu-button').focus();}});
      Object.assign(window,{toggleModuleMenu,closeModuleMenu,chooseMenuModule,returnToLanding});

      // A playful simulation, separate from real-world road-crossing guidance.
      let crossingGame = {started:false,finished:false,score:0,row:4,col:3,timer:null,message:''};
      function stopCrossingTimer(){if(crossingGame.timer!==null){clearInterval(crossingGame.timer);crossingGame.timer=null;}}
      function resetCrossingGame(){stopCrossingTimer();crossingGame={started:false,finished:false,score:0,row:4,col:3,timer:null,message:'',lanes:[[0,4],[2,5],[1,5]],ticks:0};}
      function startCrossingGame(){resetCrossingGame();crossingGame.started=true;crossingGame.message='Use the arrows to help HALO reach the other side.';crossingGame.timer=setInterval(crossingTick,550);renderActiveStage();}
      function crossingCollision(){if(crossingGame.row>=1&&crossingGame.row<=3&&crossingGame.lanes[crossingGame.row-1].includes(crossingGame.col)){crossingGame.row=4;crossingGame.col=3;crossingGame.message='Try again! Watch the moving cars.';playSound('boing');return true;}return false;}
      function crossingTick(){if(!crossingGame.started||crossingGame.finished||state.activeSection!=='road'||state.activeModule!=='r_cross'||normalizeLvl(state.currentLevel)!==3){stopCrossingTimer();return;}crossingGame.ticks++;crossingGame.lanes=crossingGame.lanes.map((lane,i)=>lane.map(c=>(c+(i===1?-1:1)+7)%7));crossingCollision();renderActiveStage();}
      function moveCrossing(dr,dc){if(!crossingGame.started||crossingGame.finished)return;crossingGame.row=Math.max(0,Math.min(4,crossingGame.row+dr));crossingGame.col=Math.max(0,Math.min(6,crossingGame.col+dc));if(crossingCollision()){renderActiveStage();return;}if(crossingGame.row===0){crossingGame.score++;playSound('pop');if(crossingGame.score>=3){crossingGame.finished=true;stopCrossingTimer();crossingGame.message='You helped HALO across three times!';completeIsland('r_cross');}else{crossingGame.row=4;crossingGame.col=3;crossingGame.message='Great crossing! Go again.';}}renderActiveStage();}
      function renderCrossingGame(stage){const g=crossingGame;let rows='';for(let row=0;row<5;row++){rows+=`<div class="cross-row ${row===0||row===4?'cross-path':'cross-road'}">`;for(let col=0;col<7;col++){const isPlayer=g.row===row&&g.col===col,car=row>=1&&row<=3&&g.lanes?.[row-1]?.includes(col);rows+=`<div class="cross-cell">${isPlayer?'<span class="cross-player" aria-label="HALO">🐯</span>':car?`<span class="cross-car" aria-label="Car">${row===2?'🚙':'🚗'}</span>`:''}</div>`;}rows+='</div>';}
        stage.innerHTML=`<div class="cross-shell"><div class="cross-top"><button class="cross-back" type="button" onclick="goHome()">← All activities</button><span class="cross-badge">⭐ ${g.score} / 3</span></div><div class="cross-intro"><div class="cross-kicker">🚦 ROAD SAFETY · LEVEL 3</div><h2>Crossing Adventure</h2><p>Help HALO cross the road three times. Watch for moving cars!</p></div><div class="cross-board" aria-label="Game board with roads, cars and HALO">${rows}</div><p class="cross-message" role="status">${g.finished?'🎉 '+g.message:g.started?g.message:'Ready to play?'}</p>${!g.started||g.finished?`<div class="cross-actions"><button type="button" class="cross-play" onclick="startCrossingGame()">${g.finished?'Play again ↻':'Start game →'}</button>${g.finished?'<button type="button" class="cross-secondary" onclick="goToNextIsland(\'r_cross\')">Next activity →</button>':''}</div>`:`<div class="cross-controls" aria-label="Game controls"><button type="button" class="cross-up" onclick="moveCrossing(-1,0)" aria-label="Move up">↑</button><button type="button" onclick="moveCrossing(0,-1)" aria-label="Move left">←</button><button type="button" onclick="moveCrossing(1,0)" aria-label="Move down">↓</button><button type="button" onclick="moveCrossing(0,1)" aria-label="Move right">→</button></div><p class="cross-keyhint">Tap the arrows or use your keyboard.</p>`}<div class="cross-reminder">In real life: stop, look both ways and listen. Use a safe crossing and ask an adult for help when needed.</div></div>`;
      }
      document.addEventListener('keydown',e=>{if(state.activeSection!=='road'||state.activeModule!=='r_cross'||normalizeLvl(state.currentLevel)!==3||!crossingGame.started||crossingGame.finished)return;const menu=document.getElementById('module-menu-panel'),wheel=document.getElementById('wheel-modal');if((menu&&!menu.hidden)||(wheel&&!wheel.hidden)||/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName))return;const moves={ArrowUp:[-1,0],ArrowDown:[1,0],ArrowLeft:[0,-1],ArrowRight:[0,1]};if(moves[e.key]){e.preventDefault();moveCrossing(...moves[e.key]);}});
      Object.assign(window,{startCrossingGame,moveCrossing});

      setKiriMessage(HALO_ENCOURAGEMENTS[0].main, HALO_ENCOURAGEMENTS[0].sub, false);
      updateHeaderUI();
    })();
  