/* TAM SİQNAL — iki dilli interfeys (AZ / EN) */
(function (global) {
  const DICT = {
    /* ---- ümumi ---- */
    'brand.project': { az: 'Tam siqnal', en: 'Full signal' },
    'brand.company': { az: 'Azerconnect Group', en: 'Azerconnect Group' },
    'brand.logoHint': { az: 'Loqo üçün yer', en: 'Logo placeholder' },
    'common.sound': { az: 'Səs', en: 'Sound' },
    'common.soundOn': { az: 'Səs aktivdir', en: 'Sound on' },
    'common.soundOff': { az: 'Səs söndürülüb', en: 'Sound off' },
    'common.soundTest': { az: 'Səsi yoxla', en: 'Test sound' },
    'common.language': { az: 'Dil', en: 'Language' },
    'common.back': { az: 'Geri', en: 'Back' },
    'common.close': { az: 'Bağla', en: 'Close' },
    'common.copy': { az: 'Kopyala', en: 'Copy' },
    'common.copied': { az: 'Kopyalandı', en: 'Copied' },
    'common.save': { az: 'Yadda saxla', en: 'Save' },
    'common.cancel': { az: 'Ləğv et', en: 'Cancel' },
    'common.confirm': { az: 'Təsdiqlə', en: 'Confirm' },
    'common.loading': { az: 'Yüklənir…', en: 'Loading…' },
    'common.retry': { az: 'Yenidən cəhd et', en: 'Retry' },
    'common.online': { az: 'Onlayn', en: 'Online' },
    'common.offline': { az: 'Offlayn', en: 'Offline' },
    'common.connected': { az: 'Bağlantı var', en: 'Connected' },
    'common.disconnected': { az: 'Bağlantı kəsildi', en: 'Disconnected' },
    'common.waiting': { az: 'Gözlənilir', en: 'Waiting' },
    'common.ready': { az: 'Hazırdır', en: 'Ready' },
    'common.minutes': { az: 'dəqiqə', en: 'minutes' },
    'common.min': { az: 'dəq', en: 'min' },
    'common.sec': { az: 'san', en: 'sec' },
    'common.participant': { az: 'İştirakçı', en: 'Participant' },
    'common.team': { az: 'Komanda', en: 'Team' },
    'common.you': { az: 'siz', en: 'you' },
    'common.error': { az: 'Xəta', en: 'Error' },
    'common.networkError': { az: 'Şəbəkə xətası. Yenidən cəhd edin.', en: 'Network error. Please try again.' },
    'common.reconnecting': { az: 'Yenidən qoşulur…', en: 'Reconnecting…' },
    'common.connecting': { az: 'Bağlanır…', en: 'Connecting…' },
    'common.na': { az: '—', en: '—' },

    /* ---- ana səhifə ---- */
    'home.status': { az: 'Şəbəkə çöküb · siqnal yoxdur', en: 'Network down · no signal' },
    'home.title': { az: 'TAM SİQNAL', en: 'FULL SIGNAL' },
    'home.subtitle': { az: 'Şəbəkə çöküb', en: 'The network is down' },
    'home.tagline': { az: '45 dəqiqə. 5 əməkdaş. 3 dəyər. 1 missiya.', en: '45 minutes. 5 employees. 3 values. 1 mission.' },
    'home.cta': { az: 'MİSSİYAYA QOŞUL', en: 'JOIN THE MISSION' },
    'home.join': { az: 'Oyuna qoşul', en: 'Join the game' },
    'home.host': { az: 'Aparıcı girişi', en: 'Host login' },
    'home.screen': { az: 'Ümumi ekran', en: 'Shared screen' },
    'home.meta.time': { az: 'Dəqiqə', en: 'Minutes' },
    'home.meta.players': { az: 'Əməkdaş', en: 'Employees' },
    'home.meta.values': { az: 'Dəyər', en: 'Values' },
    'home.meta.mission': { az: 'Missiya', en: 'Mission' },
    'home.valuesTitle': { az: 'Missiyanın üç dəyəri', en: 'The three values of the mission' },
    'home.valuesLead': {
      az: 'Oyun Azerconnect Group-un korporativ dəyərləri üzərində qurulub. Hər missiya bir dəyəri sınağa çəkir.',
      en: 'The game is built on Azerconnect Group’s corporate values. Each mission puts one value to the test.'
    },
    'home.howTitle': { az: 'Necə işləyir', en: 'How it works' },
    'home.how1t': { az: 'Otaq yaradın', en: 'Create a room' },
    'home.how1d': { az: 'Aparıcı altırəqəmli kod və QR kod yaradır.', en: 'The host generates a six-digit code and a QR code.' },
    'home.how2t': { az: 'Komanda yığılın', en: 'Assemble the team' },
    'home.how2d': { az: 'Beş əməkdaş öz telefonu ilə qoşulur və hazır olur.', en: 'Five employees join from their own phones and get ready.' },
    'home.how3t': { az: 'Siqnalı bərpa edin', en: 'Restore the signal' },
    'home.how3d': { az: 'Üç missiyanı tamamlayıb final kodunu daxil edin.', en: 'Complete three missions and enter the final code.' },
    'home.techTitle': { az: 'Texniki tələblər', en: 'Technical requirements' },
    'home.techLead': {
      az: 'Hər iştirakçıya mobil telefon və ya noutbuk, stabil internet və qulaqlıq tövsiyə olunur. Oyun brauzerdə işləyir, quraşdırma tələb etmir.',
      en: 'Each participant needs a phone or laptop, a stable connection and ideally headphones. The game runs in the browser, no installation required.'
    },

    /* ---- qeydiyyat ---- */
    'reg.title': { az: 'İştirakçı qeydiyyatı', en: 'Participant registration' },
    'reg.lead': { az: 'Missiyaya qoşulmaq üçün məlumatlarınızı doldurun.', en: 'Fill in your details to join the mission.' },
    'reg.firstName': { az: 'Ad', en: 'First name' },
    'reg.lastName': { az: 'Soyad', en: 'Last name' },
    'reg.department': { az: 'Departament', en: 'Department' },
    'reg.position': { az: 'Vəzifə', en: 'Position' },
    'reg.roomCode': { az: 'Oyun otağının kodu', en: 'Game room code' },
    'reg.roomCodeHint': { az: '6 rəqəmli kod — aparıcıdan və ya QR koddan', en: '6-digit code — from the host or the QR code' },
    'reg.privacy': {
      az: 'Məlumatlarınız yalnız bu korporativ oyun sessiyası çərçivəsində, komanda daxilində iştirakçıların tanınması və yekun statistik hesabat üçün toplanır. Oyun bitdikdən sonra məlumatlar aparıcı tərəfindən silinə bilər.',
      en: 'Your data is collected solely within this corporate game session, to identify participants inside the team and for the final statistics report. After the game, the host may delete the data.'
    },
    'reg.start': { az: 'BAŞLA', en: 'START' },
    'reg.required': { az: 'Bütün xanaları doldurun', en: 'Fill in all fields' },
    'reg.joining': { az: 'Qoşulur…', en: 'Joining…' },
    'reg.fillAll': { az: 'BAŞLA düyməsi bütün xanalar doldurulduqda aktivləşir.', en: 'The START button activates once all fields are filled.' },
    'reg.roomFound': { az: 'Otaq tapıldı', en: 'Room found' },
    'reg.roomNotFound': { az: 'Bu kodla otaq tapılmadı', en: 'No room found with this code' },
    'reg.seatsLeft': { az: 'boş yer', en: 'seats left' },
    'reg.full': { az: 'Bu otaq doludur (5/5). Altıncı iştirakçı qəbul edilmir.', en: 'This room is full (5/5). A sixth participant is not allowed.' },
    'reg.alreadyStarted': { az: 'Bu otaqda oyun artıq başlayıb.', en: 'The game in this room has already started.' },
    'reg.errorValidation': { az: 'Bütün xanaları düzgün doldurun.', en: 'Please fill in all fields correctly.' },
    'reg.errorRoomNotFound': { az: 'Otaq kodu yanlışdır.', en: 'Room code is incorrect.' },
    'reg.errorRoomClosed': { az: 'Bu otaq artıq bağlanıb.', en: 'This room is already closed.' },

    /* ---- gözləmə otağı ---- */
    'lobby.title': { az: 'Komanda gözləmə otağı', en: 'Team waiting room' },
    'lobby.lead': { az: 'Beş əməkdaş hazır olduqda oyun avtomatik başlayacaq.', en: 'The game starts automatically once all five employees are ready.' },
    'lobby.ready': { az: 'HAZIRAM', en: 'I AM READY' },
    'lobby.readyCancel': { az: 'HAZIRLIĞI LƏĞV ET', en: 'CANCEL READY' },
    'lobby.waitingNote': { az: 'Bütün komanda üzvləri hazır olana qədər gözləyin.', en: 'Wait until all team members are ready.' },
    'lobby.allReady': { az: 'Hamı hazırdır! Oyun başlayır…', en: 'Everyone is ready! Game starting…' },
    'lobby.room': { az: 'Otaq', en: 'Room' },
    'lobby.yourSeat': { az: 'Sizin nömrəniz', en: 'Your number' },
    'lobby.leave': { az: 'Otaqdan çıx', en: 'Leave room' },
    'lobby.startingIn': { az: 'Oyun başlayır', en: 'Game starts in' },
    'lobby.soundHint': {
      az: 'Qulaqlıqdan istifadə edin. Səs ümumi ekrandan da verilə bilər.',
      en: 'Use headphones. Sound can also be played from the shared screen.'
    },
    'lobby.missing': { az: 'gözlənilir', en: 'waiting' },

    /* ---- missiya ümumi ---- */
    'mission.value': { az: 'Dəyər', en: 'Value' },
    'mission.m1.name': { az: 'İtirilmiş siqnal', en: 'The Lost Signal' },
    'mission.m1.goal': {
      az: 'Hər birinizdə məxfi ipucu kartı var. Kartlarınızı şifahi izah edin, məlumatları birləşdirin və beşrəqəmli bərpa kodunu tapın.',
      en: 'Each of you holds a secret clue card. Explain your cards out loud, combine the information and find the five-digit recovery code.'
    },
    'mission.m2.name': { az: 'Şəbəkənin yenidən qurulması', en: 'Rebuilding the Network' },
    'mission.m2.goal': {
      az: 'Hər modulun açarı başqa iştirakçıdadır. Açarları bir-birinizə şifahi ötürün, modulları açın və xəritə hissələrini ortaq xəritəyə yerləşdirin.',
      en: 'Every module’s key is held by someone else. Pass the keys verbally, unlock your modules and place the map fragments on the shared map.'
    },
    'mission.m3.name': { az: 'Alternativ marşrut', en: 'Alternative Route' },
    'mission.m3.goal': {
      az: 'Standart marşrut işləmir. Hər iştirakçıdakı məxfi məlumatı paylaşın, xəritə üzərində alternativ marşrut qurun və final kodunu açın.',
      en: 'The standard route does not work. Share the private information each of you holds, build an alternative route on the map and unlock the final code.'
    },
    'mission.locked': { az: 'Missiya hələ açıq deyil', en: 'Mission not open yet' },
    'mission.lockedNote': {
      az: 'Əvvəlki missiya tamamlandıqda bu mərhələ bütün cihazlarda avtomatik açılacaq.',
      en: 'This stage opens automatically on all devices once the previous mission is completed.'
    },
    'mission.lockedSound': { az: 'Kilidli', en: 'Locked' },

    /* ---- missiya 1 ---- */
    'm1.cardLabel': { az: 'Məxfi ipucu kartı', en: 'Secret clue card' },
    'm1.station': { az: 'Stansiya', en: 'Station' },
    'm1.channelX': { az: 'Kanal X', en: 'Channel X' },
    'm1.channelY': { az: 'Kanal Y', en: 'Channel Y' },
    'm1.secretInfo': { az: 'Məxfi məlumat', en: 'Secret information' },
    'm1.orderHint': { az: 'Ardıcıllıq ipucu', en: 'Sequence hint' },
    'm1.cardLocked': { az: 'Kartın açılmasına', en: 'Card unlocks in' },
    'm1.cardReady': { az: 'Kartınız açıldı — komandaya oxuyun', en: 'Your card is open — read it to the team' },
    'm1.shareTitle': { az: 'Məlumatımı paylaşdım', en: 'I have shared my information' },
    'm1.shareHint': {
      az: 'Kartınızdakı məlumatı komandaya şifahi çatdırdıqdan sonra təsdiqləyin.',
      en: 'Confirm after you have verbally passed the information on your card to the team.'
    },
    'm1.shareDone': { az: 'Paylaşım təsdiqləndi', en: 'Sharing confirmed' },
    'm1.confirmed': { az: 'Təsdiqləyib', en: 'Confirmed' },
    'm1.teamPanel': { az: 'Komanda cavab paneli', en: 'Team answer panel' },
    'm1.teamPanelHint': {
      az: 'Stansiyaları düzgün ardıcıllıqla düzün və etibarlı kanalı seçin — kod avtomatik formalaşır.',
      en: 'Arrange the stations in the correct order and select the reliable channel — the code is generated automatically.'
    },
    'm1.orderTitle': { az: 'Stansiyaların ardıcıllığı', en: 'Station sequence' },
    'm1.dragHint': { az: 'Sürüşdürərək sıralayın', en: 'Drag to reorder' },
    'm1.codeTitle': { az: 'Bərpa kodu', en: 'Recovery code' },
    'm1.submit': { az: 'Kodu göndər', en: 'Submit code' },
    'm1.waitOthers': { az: 'Bütün iştirakçılar paylaşımı təsdiqləməlidir', en: 'All participants must confirm sharing' },
    'm1.wrong': { az: 'Kod yanlışdır. Məlumatları yenidən müqayisə edin.', en: 'Incorrect code. Compare the information again.' },
    'm1.solvedTitle': { az: 'Rəqəmsal kilid açıldı', en: 'Digital lock opened' },
    'm1.solvedText': { az: 'İtirilmiş siqnal tapıldı. Növbəti missiya açılır…', en: 'The lost signal is found. Next mission is opening…' },
    'm1.trustedChannel': { az: 'Etibarlı kanal', en: 'Reliable channel' },
    'm1.qUsed': { az: 'İstifadə olunan rəqəm', en: 'Digit used' },
    'm1.attempts': { az: 'Cəhd', en: 'Attempts' },
    'm1.manualCode': { az: 'Kodu əl ilə daxil et', en: 'Enter the code manually' },
    'm1.teamCode': { az: 'Komandanın kodu', en: 'Team code' },

    /* ---- missiya 2 ---- */
    'm2.heldKey': { az: 'Sizdə olan açar', en: 'Key in your hands' },
    'm2.heldKeyNote': {
      az: 'Bu açar sizin deyil. Onu {seat}-ci iştirakçıya şifahi deyin.',
      en: 'This key is not yours. Pass it verbally to participant {seat}.'
    },
    'm2.myModule': { az: 'Sizin modulunuz', en: 'Your module' },
    'm2.moduleNote': { az: 'Modul {seat} · yalnız siz aça bilərsiniz', en: 'Module {seat} · only you can unlock it' },
    'm2.enterKey': { az: 'Modulun açarını daxil edin', en: 'Enter your module key' },
    'm2.unlock': { az: 'Modulu aç', en: 'Unlock module' },
    'm2.wrongKey': { az: 'Açar yanlışdır. Açarı sizə başqa iştirakçı deyir.', en: 'Wrong key. Another participant holds your key.' },
    'm2.unlocked': { az: 'Modul açıldı', en: 'Module unlocked' },
    'm2.fragment': { az: 'Xəritə hissəniz', en: 'Your map fragment' },
    'm2.place': { az: 'Ortaq xəritəyə yerləşdir', en: 'Place on shared map' },
    'm2.placed': { az: 'Yerləşdirildi', en: 'Placed' },
    'm2.sharedMap': { az: 'Ortaq şəbəkə xəritəsi', en: 'Shared network map' },
    'm2.mapProgress': { az: 'Yerləşdirilmiş hissələr', en: 'Placed fragments' },
    'm2.allPlaced': { az: 'Xəritə tamamlandı — şəbəkə 66% bərpa olundu', en: 'Map complete — network restored to 66%' },
    'm2.needUnlock': { az: 'Əvvəlcə modulu açın', en: 'Unlock the module first' },
    'm2.seatStatus': { az: '{seat}-ci iştirakçının modulu', en: 'Participant {seat} module' },
    'm2.fragmentFor': { az: 'Xəritə hissəsi', en: 'Map fragment' },

    /* ---- missiya 3 ---- */
    'm3.myInfo': { az: 'Sizin məxfi məlumatınız', en: 'Your private information' },
    'm3.mapTitle': { az: 'Şəbəkə xəritəsi', en: 'Network map' },
    'm3.mapHint': {
      az: 'Stansiyaları ardıcıl seçərək marşrut yaradın. Yalnız mövcud bağlantılar üzrə hərəkət edin.',
      en: 'Click stations in sequence to build a route. Move only along existing connections.'
    },
    'm3.standardRoute': { az: 'Standart marşrut', en: 'Standard route' },
    'm3.standardNote': { az: 'Bu marşrutla şəbəkənin bərpası mümkün deyil.', en: 'This route cannot restore the network.' },
    'm3.yourRoute': { az: 'Komandanın marşrutu', en: 'Team route' },
    'm3.reset': { az: 'Marşrutu sıfırla', en: 'Reset route' },
    'm3.notConnected': { az: '{a} → {b} bağlantısı yoxdur', en: 'No connection {a} → {b}' },
    'm3.standardBlocked': { az: 'Standart marşrut bloklanıb — alternativ həll tapın.', en: 'Standard route is blocked — find an alternative.' },
    'm3.routeBlocked': { az: 'Bu marşrut bərpanı təmin etmir. Məhdudiyyətləri yenidən təhlil edin.', en: 'This route does not restore the network. Re-analyze the constraints.' },
    'm3.solved': { az: 'Alternativ marşrut təsdiqləndi', en: 'Alternative route confirmed' },
    'm3.finalPanel': { az: 'Final kod paneli açıldı', en: 'Final code panel unlocked' },
    'm3.attempts': { az: 'Yanlış cəhdlər', en: 'Wrong attempts' },
    'm3.routeComplete': { az: 'Marşrut tamamlandı', en: 'Route complete' },
    'm3.stationId': { az: 'ID', en: 'ID' },
    'm3.step': { az: 'addım', en: 'step' },
    'm3.hintStart': { az: 'Bərpa marşrutu A stansiyasından başlamalıdır.', en: 'The recovery route must start at Station A.' },

    /* ---- final ---- */
    'final.title': { az: 'Şəbəkənin bərpası', en: 'Network recovery' },
    'final.lead': {
      az: 'Beşrəqəmli bərpa kodunu daxil edin və siqnalı bərpa edin.',
      en: 'Enter the five-digit recovery code and restore the signal.'
    },
    'final.offline': { az: 'OFFLINE', en: 'OFFLINE' },
    'final.online': { az: 'ONLINE', en: 'ONLINE' },
    'final.signal': { az: 'Siqnal səviyyəsi', en: 'Signal level' },
    'final.confirm': { az: 'TƏSDİQLƏ', en: 'CONFIRM' },
    'final.clear': { az: 'SİL', en: 'CLEAR' },
    'final.wrong': { az: 'Kod yanlışdır. Şəbəkə hələ offlayndır.', en: 'Wrong code. The network is still offline.' },
    'final.waitRoute': { az: 'Final panel üçün əvvəlcə alternativ marşrutu tamamlayın.', en: 'Complete the alternative route to unlock the final panel.' },
    'final.restoring': { az: 'Bərpa protokolu işə salınır…', en: 'Recovery protocol initiated…' },
    'final.timeUsed': { az: 'İstifadə olunan vaxt', en: 'Time used' },
    'final.timeLeft': { az: 'Qalan vaxt', en: 'Time left' },

    /* ---- uğur ---- */
    'success.restored': { az: 'ŞƏBƏKƏ BƏRPA OLUNDU', en: 'NETWORK RESTORED' },
    'success.fullSignal': { az: 'TAM SİQNAL', en: 'FULL SIGNAL' },
    'success.completed': { az: 'Missiya uğurla tamamlandı!', en: 'Mission accomplished successfully!' },
    'success.valuesTitle': { az: 'Bu missiyada yaşadığınız dəyərlər', en: 'The values you lived in this mission' },
    'success.toResults': { az: 'Nəticələrə bax', en: 'View results' },
    'success.again': { az: 'Yeni oyun', en: 'New game' },

    /* ---- vaxt bitdi ---- */
    'timeover.title': { az: 'Vaxt bitdi', en: 'Time is up' },
    'timeover.text': {
      az: '45 dəqiqə tamamlandı, şəbəkə bərpa olunmadı. Nəticələrə baxa bilərsiniz.',
      en: 'The 45 minutes are over and the network was not restored. You can view the results.'
    },

    /* ---- nəticə ---- */
    'results.title': { az: 'Nəticə', en: 'Result' },
    'results.team': { az: 'Komanda', en: 'Team' },
    'results.status': { az: 'Status', en: 'Status' },
    'results.progress': { az: 'Şəbəkənin bərpası', en: 'Network recovery' },
    'results.elapsed': { az: 'Oyun müddəti', en: 'Game duration' },
    'results.missions': { az: 'Missiyalar', en: 'Missions' },
    'results.mission': { az: 'Missiya', en: 'Mission' },
    'results.missionTime': { az: 'Tamamlanma anı', en: 'Completed at' },
    'results.attempts': { az: 'Cəhdlər', en: 'Attempts' },
    'results.noData': { az: 'Məlumat yoxdur', en: 'No data' },
    'results.copyLink': { az: 'Linki kopyala', en: 'Copy link' },
    'results.stats': { az: 'Statistik hesabat', en: 'Statistics report' },

    /* ---- admin ---- */
    'admin.title': { az: 'Aparıcının idarəetmə paneli', en: 'Host control panel' },
    'admin.login': { az: 'Aparıcı girişi', en: 'Host login' },
    'admin.password': { az: 'Parol', en: 'Password' },
    'admin.enter': { az: 'Daxil ol', en: 'Sign in' },
    'admin.wrongPassword': { az: 'Parol yanlışdır', en: 'Wrong password' },
    'admin.logout': { az: 'Çıxış', en: 'Sign out' },
    'admin.rooms': { az: 'Oyun otaqları', en: 'Game rooms' },
    'admin.newRoom': { az: 'Yeni otaq', en: 'New room' },
    'admin.teamName': { az: 'Komandanın adı', en: 'Team name' },
    'admin.scenario': { az: 'Ssenari', en: 'Scenario' },
    'admin.create': { az: 'Otaq yarat', en: 'Create room' },
    'admin.noRooms': { az: 'Hələ otaq yoxdur', en: 'No rooms yet' },
    'admin.roomCode': { az: 'Giriş kodu', en: 'Access code' },
    'admin.qr': { az: 'QR kod', en: 'QR code' },
    'admin.joinLink': { az: 'Qoşulma linki', en: 'Join link' },
    'admin.participants': { az: 'İştirakçılar', en: 'Participants' },
    'admin.start': { az: 'Oyunu başlat', en: 'Start game' },
    'admin.pause': { az: 'Fasilə', en: 'Pause' },
    'admin.resume': { az: 'Davam et', en: 'Resume' },
    'admin.end': { az: 'Oyunu bitir', en: 'End game' },
    'admin.extend': { az: 'Əlavə vaxt', en: 'Extra time' },
    'admin.add5': { az: '+5 dəqiqə', en: '+5 minutes' },
    'admin.add10': { az: '+10 dəqiqə', en: '+10 minutes' },
    'admin.reset': { az: 'Oyunu sıfırla', en: 'Reset game' },
    'admin.remove': { az: 'Çıxar', en: 'Remove' },
    'admin.reconnect': { az: 'Yenidən qoş', en: 'Reconnect' },
    'admin.edit': { az: 'Redaktə', en: 'Edit' },
    'admin.connection': { az: 'Bağlantı', en: 'Connection' },
    'admin.answers': { az: 'Düzgün cavablar', en: 'Correct answers' },
    'admin.m1answer': { az: 'Missiya 1 — ardıcıllıq və kod', en: 'Mission 1 — sequence and code' },
    'admin.m2answer': { az: 'Missiya 2 — modul açarları', en: 'Mission 2 — module keys' },
    'admin.m3answer': { az: 'Missiya 3 — marşrut və final kod', en: 'Mission 3 — route and final code' },
    'admin.events': { az: 'Hadisələr jurnalı', en: 'Event log' },
    'admin.stats': { az: 'Statistika', en: 'Statistics' },
    'admin.openStats': { az: 'Hesabatı aç', en: 'Open report' },
    'admin.screen': { az: 'Ümumi ekranı aç', en: 'Open shared screen' },
    'admin.copyLink': { az: 'Linki kopyala', en: 'Copy link' },
    'admin.noRoomSelected': { az: 'Otaq seçin', en: 'Select a room' },
    'admin.roomCreated': { az: 'Otaq yaradıldı', en: 'Room created' },
    'admin.confirmEnd': { az: 'Oyunu bitirmək istədiyinizə əminsiniz?', en: 'Are you sure you want to end the game?' },
    'admin.confirmReset': { az: 'Oyunu sıfırlamaq istədiyinizə əminsiniz? Bütün irəliləyiş silinəcək.', en: 'Reset the game? All progress will be lost.' },
    'admin.testTools': { az: 'Test alətləri', en: 'Test tools' },
    'admin.skipMission': { az: 'Missiyanı tamamla', en: 'Complete mission' },
    'admin.seat': { az: 'Nömrə', en: 'Seat' },
    'admin.name': { az: 'Ad Soyad', en: 'Name' },
    'admin.department': { az: 'Departament', en: 'Department' },
    'admin.position': { az: 'Vəzifə', en: 'Position' },
    'admin.ready': { az: 'Hazır', en: 'Ready' },
    'admin.status': { az: 'Status', en: 'Status' },
    'admin.actions': { az: 'Əməliyyatlar', en: 'Actions' },
    'admin.timeLeft': { az: 'Qalan vaxt', en: 'Time left' },
    'admin.progress': { az: 'Bərpa', en: 'Recovery' },
    'admin.value': { az: 'Dəyər', en: 'Value' },
    'admin.live': { az: 'Canlı', en: 'Live' },
    'admin.logEmpty': { az: 'Hələ hadisə yoxdur', en: 'No events yet' },
    'admin.deleteRoom': { az: 'Otağı sil', en: 'Delete room' },
    'admin.deleted': { az: 'Otaq silindi', en: 'Room deleted' },
    'admin.reconnectLink': { az: 'Yenidən qoşulma linki kopyalandı', en: 'Reconnect link copied' },
    'admin.recommended': { az: 'Tövsiyə olunan müddət', en: 'Recommended duration' },
    'admin.confirmDelete': { az: 'Bu otaq və bütün məlumatları silinsin?', en: 'Delete this room and all its data?' },

    /* ---- statistik hesabat ---- */
    'stats.title': { az: 'Statistik hesabat', en: 'Statistics report' },
    'stats.export': { az: 'CSV yüklə', en: 'Download CSV' },
    'stats.print': { az: 'Çap et', en: 'Print' },
    'stats.overview': { az: 'Ümumi göstəricilər', en: 'Overview' },
    'stats.teamProgress': { az: 'Missiyalar üzrə irəliləyiş', en: 'Progress by mission' },
    'stats.participants': { az: 'İştirakçılar', en: 'Participants' },
    'stats.timeline': { az: 'Hadisələr xronologiyası', en: 'Event timeline' },
    'stats.completed': { az: 'Tamamlandı', en: 'Completed' },
    'stats.notCompleted': { az: 'Tamamlanmadı', en: 'Not completed' },
    'stats.answer': { az: 'Düzgün cavab', en: 'Correct answer' },

    /* ---- səhvlər ---- */
    'err.ROOM_NOT_FOUND': { az: 'Otaq tapılmadı', en: 'Room not found' },
    'err.ROOM_FULL': { az: 'Otaq doludur (5/5)', en: 'Room is full (5/5)' },
    'err.ROOM_CLOSED': { az: 'Otaq bağlanıb', en: 'Room is closed' },
    'err.GAME_ALREADY_STARTED': { az: 'Oyun artıq başlayıb', en: 'Game already started' },
    'err.VALIDATION': { az: 'Məlumatlar natamamdır', en: 'Incomplete data' },
    'err.INVALID_TOKEN': { az: 'Sessiya etibarsızdır — yenidən qeydiyyatdan keçin', en: 'Invalid session — register again' },
    'err.NOT_OPEN': { az: 'Bu mərhələ hələ açıq deyil', en: 'This stage is not open yet' },
    'err.NOT_IN_LOBBY': { az: 'Oyun artıq başlayıb', en: 'The game has already started' },
    'err.WAIT_CONFIRMATIONS': { az: 'Bütün iştirakçılar paylaşımı təsdiqləməlidir', en: 'All participants must confirm sharing' },
    'err.BAD_CODE': { az: 'Kod 5 rəqəm olmalıdır', en: 'The code must be 5 digits' },
    'err.WRONG_CODE': { az: 'Kod yanlışdır', en: 'Wrong code' },
    'err.WRONG_KEY': { az: 'Açar yanlışdır', en: 'Wrong key' },
    'err.ALREADY_UNLOCKED': { az: 'Modul artıq açıqdır', en: 'Module already unlocked' },
    'err.ALREADY_PLACED': { az: 'Hissə artıq yerləşdirilib', en: 'Fragment already placed' },
    'err.LOCKED': { az: 'Əvvəlcə modulu açın', en: 'Unlock the module first' },
    'err.NOT_CONNECTED': { az: 'Bu stansiyalar arasında bağlantı yoxdur', en: 'No connection between these stations' },
    'err.STANDARD_ROUTE_BLOCKED': { az: 'Standart marşrut bloklanıb', en: 'Standard route is blocked' },
    'err.ROUTE_BLOCKED': { az: 'Bu marşrut bərpanı təmin etmir', en: 'This route does not restore the network' },
    'err.DUPLICATE_STATION': { az: 'Eyni stansiya təkrar seçilib', en: 'Station selected twice' },
    'err.ALREADY_SOLVED': { az: 'Bu mərhələ artıq tamamlanıb', en: 'This stage is already completed' },
    'err.UNAUTHORIZED': { az: 'İcazə yoxdur', en: 'Unauthorized' },
    'err.NO_PARTICIPANTS': { az: 'İştirakçı yoxdur', en: 'No participants' },
    'err.SERVER_ERROR': { az: 'Server xətası', en: 'Server error' },
    'err.UNKNOWN_ACTION': { az: 'Naməlum əməliyyat', en: 'Unknown action' },
    'err.TOO_LATE': { az: 'Oyun başladıqdan sonra dəyişmək olmaz', en: 'Cannot change after the game starts' }
  };

  const LANGS = ['az', 'en'];
  let lang = 'az';

  try {
    const saved = localStorage.getItem('ts_lang');
    if (saved && LANGS.includes(saved)) lang = saved;
  } catch (e) {}

  function t(key, vars) {
    const entry = DICT[key];
    let str = entry ? entry[lang] || entry.az : key;
    if (vars) {
      Object.keys(vars).forEach((k) => {
        str = str.replace(new RegExp('\\{' + k + '\\}', 'g'), vars[k]);
      });
    }
    return str;
  }

  function getLang() {
    return lang;
  }

  function setLang(next) {
    if (!LANGS.includes(next)) return;
    lang = next;
    try { localStorage.setItem('ts_lang', next); } catch (e) {}
    document.documentElement.lang = next === 'az' ? 'az' : 'en';
    apply();
    document.dispatchEvent(new CustomEvent('langchange', { detail: { lang } }));
  }

  function apply(root) {
    const scope = root || document;
    scope.querySelectorAll('[data-i18n]').forEach((el) => {
      const key = el.getAttribute('data-i18n');
      const val = t(key);
      if (el.hasAttribute('data-i18n-html')) el.innerHTML = val;
      else el.textContent = val;
    });
    scope.querySelectorAll('[data-i18n-placeholder]').forEach((el) => {
      el.setAttribute('placeholder', t(el.getAttribute('data-i18n-placeholder')));
    });
    scope.querySelectorAll('[data-i18n-title]').forEach((el) => {
      el.setAttribute('title', t(el.getAttribute('data-i18n-title')));
      el.setAttribute('aria-label', t(el.getAttribute('data-i18n-title')));
    });
    scope.querySelectorAll('[data-lang-btn]').forEach((btn) => {
      btn.classList.toggle('is-active', btn.getAttribute('data-lang-btn') === lang);
    });
  }

  function mountSwitchers() {
    document.querySelectorAll('[data-lang-btn]').forEach((btn) => {
      btn.addEventListener('click', () => setLang(btn.getAttribute('data-lang-btn')));
    });
  }

  global.I18N = { t, setLang, getLang, apply, mountSwitchers, LANGS };
})(window);
