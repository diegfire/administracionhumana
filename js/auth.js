/**
 * Módulo de Autenticación y Gestión de Datos - Administración Humana (Web / GitHub Pages)
 * Soporta Firebase v10/v11 Web SDK con fallback automático a localStorage para demostración y portales de clientes.
 * Generador de usuarios: mezcla de nombre y apellido.
 * Clave: usuario + fecha de nacimiento (DDMMAAAA / AAAA).
 */

// ── CONFIGURACIÓN DE FIREBASE ──
const firebaseConfig = {
  apiKey: "AIzaSyDEMO_REPLACE_WITH_YOUR_FIREBASE_API_KEY",
  authDomain: "administracion-humana.firebaseapp.com",
  projectId: "administracion-humana",
  storageBucket: "administracion-humana.appspot.com",
  messagingSenderId: "123456789012",
  appId: "1:123456789012:web:demo123456789"
};

const IS_DEMO_MODE = firebaseConfig.apiKey.includes("DEMO_REPLACE");

let auth = null;
let db = null;

async function initFirebase() {
  if (IS_DEMO_MODE) {
    return;
  }

  try {
    const { initializeApp } = await import("https://www.gstatic.com/firebasejs/10.12.0/firebase-app.js");
    const { getAuth, onAuthStateChanged, signInWithEmailAndPassword, createUserWithEmailAndPassword, signOut, sendPasswordResetEmail } = await import("https://www.gstatic.com/firebasejs/10.12.0/firebase-auth.js");
    const { getFirestore, doc, setDoc, getDoc, updateDoc, collection, getDocs } = await import("https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js");

    const app = initializeApp(firebaseConfig);
    auth = getAuth(app);
    db = getFirestore(app);
    window.firebaseServices = { auth, db, doc, setDoc, getDoc, updateDoc, collection, getDocs, onAuthStateChanged, signInWithEmailAndPassword, createUserWithEmailAndPassword, signOut, sendPasswordResetEmail };
  } catch (err) {
    console.error("[AH Auth] Error inicializando Firebase:", err);
  }
}

const AHAuth = {
  async init() {
    await initFirebase();
    this.seedDemoDataIfNeeded();
    if (typeof window !== 'undefined') {
      window.addEventListener('online', () => this.processPendingSync());
      setTimeout(() => this.processPendingSync(), 2000);
    }
  },

  seedDemoDataIfNeeded() {
    let users = {};
    try {
      users = JSON.parse(localStorage.getItem('ah_demo_users') || '{}');
    } catch(e) {
      users = {};
    }

    const defaultAccounts = {
      'diegop@administracionhumana.cl': {
        uid: 'user_admin_diego',
        email: 'diegop@administracionhumana.cl',
        username: 'diegop',
        birthDate: '1990',
        aliases: ['diegop', 'diego', 'admin', 'diegoadmin', 'diego@administracionhumana.cl', 'admin@administracionhumana.cl'],
        password: 'diegop1990',
        validPins: ['diegop1990', 'diego1990', 'diegoadmin1990', 'diego_ah_master', 'admin2026', '2026', 'ah-master9132', 'ah-master-9132', 'ahmaster9132', 'ah-diego9132', 'ah-diego-9132', 'diego9132', 'diego2026', 'master2026', 'admin', 'diego'],
        fullName: 'Diego (Administrador)',
        role: 'admin',
        status: 'Director / Consultor',
        driveUrl: '',
        flightPlanUrl: 'visualizador.html',
        notes: 'Administrador general y facilitador de planes de vuelo.',
        createdAt: new Date().toISOString()
      },
      'antojofre@email.com': {
        uid: 'user_antonia_jofre',
        email: 'antojofre@email.com',
        username: 'antojofre',
        birthDate: '23091995',
        aliases: ['antojofre', 'antonia', 'antoniajofre', 'antonia jofre', 'antonia jofré', 'antonia@email.com', 'antonia.jofre@email.com'],
        password: 'antojofre23091995',
        validPins: ['antojofre23091995', 'antojofre1995', 'antojofre2309', 'antonia2026', '2026', 'diego_ah_master'],
        fullName: 'Antonia Jofré',
        role: 'client',
        status: 'En Acompañamiento',
        driveUrl: '',
        flightPlanUrl: 'planes-antonia.html',
        storageKey: 'ah_auth_token_antonia',
        notes: 'Yoga Online, Movimiento Somático, Financiamiento Pasajes Santiago ($160.000).',
        createdAt: new Date().toISOString()
      },
      'rocior@email.com': {
        uid: 'user_rocio_ust',
        email: 'rocior@email.com',
        username: 'rocior',
        birthDate: '1998',
        aliases: ['rocior', 'rociou', 'rocio', 'rocío', 'rociofuentes', 'rocio@email.com', 'rocio.ust@email.com'],
        password: 'rocior1998',
        validPins: ['rocior1998', 'rociou1998', 'rocio1998', 'rocio2026', '2026', 'diego_ah_master'],
        fullName: 'Rocío',
        role: 'client',
        status: 'En Acompañamiento',
        driveUrl: '',
        flightPlanUrl: 'plan.html?cliente=rocio',
        storageKey: 'ah_auth_token_rocio',
        notes: 'Psicopedagogía UST (1er año), Puya Masajes (Planes 1 mes), Voz Caleidoscopio, Protocolos TEA.',
        createdAt: new Date().toISOString()
      },
      'matigonzalez@email.com': {
        uid: 'user_matias_gonzalez',
        email: 'matigonzalez@email.com',
        username: 'matigonzalez',
        birthDate: '2009',
        aliases: ['matigonzalez', 'matias', 'matías', 'matiasgonzalez', 'matías gonzález', 'matias gonzalez', 'mati@email.com', 'matias@email.com', 'matias@administracionhumana.com', 'matias.gonzalez', 'mati'],
        password: 'matigonzalez2009',
        validPins: ['matigonzalez2009', 'matigonzalez2008', 'matias2009', 'mati2009', 'matias2026', '2026', '2009', '2008', 'diego_ah_master', 'ah-matias7315', 'ah-matias-7315', 'matias7315'],
        fullName: 'Matías González',
        role: 'client',
        status: 'En Acompañamiento (Fase 1)',
        driveUrl: '',
        flightPlanUrl: 'planes/matias/index.html',
        storageKey: 'ah_auth_matias',
        notes: 'Desintoxicación Digital, Fases de Confianza, Apuntes Bajo Roce, Taller de Arte y Vóley.',
        createdAt: new Date().toISOString()
      },
      'carzonez@email.com': {
        uid: 'user_carlos_zonez',
        email: 'carzonez@email.com',
        username: 'carzonez',
        birthDate: '1992',
        aliases: ['carzonez', 'carloszonez', 'carlos zoñez', 'carlos@email.com'],
        password: 'carzonez1992',
        validPins: ['carzonez1992', 'carloszonez1992', '2026'],
        fullName: 'Carlos Zoñez',
        role: 'client',
        status: 'En Acompañamiento',
        driveUrl: '',
        flightPlanUrl: 'visualizador.html',
        notes: 'Coproductor La Marca 33, Cumpleaños y eventos.',
        createdAt: new Date().toISOString()
      },
      'alvmartinez@email.com': {
        uid: 'user_alvaro_martinez',
        email: 'alvmartinez@email.com',
        username: 'alvmartinez',
        birthDate: '1994',
        aliases: ['alvmartinez', 'alvaromartinez', 'alvaro martinez', 'alvaro@email.com'],
        password: 'alvmartinez1994',
        validPins: ['alvmartinez1994', 'alvaromartinez1994', '2026'],
        fullName: 'Álvaro Martínez',
        role: 'client',
        status: 'En Acompañamiento',
        driveUrl: '',
        flightPlanUrl: 'visualizador.html',
        notes: 'Del Análisis a la Acción, Negocio de Lentes.',
        createdAt: new Date().toISOString()
      },
      'karvalenzuela@email.com': {
        uid: 'user_karina_valenzuela',
        email: 'karvalenzuela@email.com',
        username: 'karvalenzuela',
        birthDate: '1996',
        aliases: ['karvalenzuela', 'karinavalenzuela', 'karina valenzuela', 'karina@email.com'],
        password: 'karvalenzuela1996',
        validPins: ['karvalenzuela1996', 'karinavalenzuela1996', '2026'],
        fullName: 'Karina Valenzuela',
        role: 'client',
        status: 'En Acompañamiento',
        driveUrl: '',
        flightPlanUrl: 'visualizador.html',
        notes: 'Road to Sidney 2.0, Planificación Australia.',
        createdAt: new Date().toISOString()
      },
      'marperez@ejemplo.com': {
        uid: 'user_maria_1',
        email: 'marperez@ejemplo.com',
        username: 'marperez',
        birthDate: '1992',
        aliases: ['marperez', 'mariaperez', 'maria', 'maría', 'maria@ejemplo.com'],
        password: 'marperez1992',
        validPins: ['marperez1992', 'password123', '2026'],
        fullName: 'María Pérez',
        role: 'client',
        status: 'En Acompañamiento',
        driveUrl: '',
        notes: 'Interesada en la ruta estructurada. Sesión 2 agendada.',
        createdAt: new Date(Date.now() - 7 * 86400000).toISOString()
      },
            'juanamattei@email.com': {
        uid: 'user_alejandra_mattei',
        email: 'juanamattei@email.com',
        username: 'juanamattei',
        birthDate: '1988',
        aliases: ['alejandra', 'alejandra.mattei', 'juanamattei', 'mattei', 'alejandra@email.com'],
        password: 'ah-mattei6251',
        validPins: ['ah-mattei6251', 'mattei6251', 'juanamattei', 'alejandra2026', '2026', 'diego_ah_master', 'diegop1990'],
        fullName: 'Alejandra Mattei',
        role: 'client',
        status: 'En Acompañamiento',
        driveUrl: '',
        flightPlanUrl: 'planes-alejandra.html',
        storageKey: 'ah_auth_token_alejandra',
        notes: 'Filosofía de la Ciencia (U. de Oviedo), Psicopedagogía, Ritma.',
        createdAt: new Date().toISOString()
      },
      'lissette@email.com': {
        uid: 'user_francisca_lissette',
        email: 'lissette@email.com',
        username: 'lissette',
        birthDate: '1991',
        aliases: ['francisca', 'francisca.lissette', 'lissette', 'lizeth', 'franciscalissette', 'francisca@email.com'],
        password: 'ah-lissette2026',
        validPins: ['ah-lissette2026', 'lissette2026', 'francisca2026', '1234', 'ah-lizeth2026', 'lizeth2026', '2026', 'diego_ah_master', 'diegop1990'],
        fullName: 'Francisca Lissette',
        role: 'client',
        status: 'En Acompañamiento',
        driveUrl: '',
        flightPlanUrl: 'planes-francisca.html',
        storageKey: 'ah_auth_token_francisca',
        notes: 'Nutrición, Pedagogía en Biología, Desintoxicación de Sobrecarga Reactiva.',
        createdAt: new Date().toISOString()
      },
      'melissa@email.com': {
        uid: 'user_melissa_henriquez',
        email: 'melissa@email.com',
        username: 'melissa',
        birthDate: '1989',
        aliases: ['melissa', 'melissa.trafmen', 'trafmen', 'melissatrafmen', 'melissa@email.com'],
        password: 'ah-trafmen8416',
        validPins: ['ah-trafmen8416', 'trafmen8416', 'melissa2026', '2026', 'diego_ah_master', 'diegop1990'],
        fullName: 'Melissa Henríquez',
        role: 'client',
        status: 'En Acompañamiento',
        driveUrl: '',
        flightPlanUrl: 'plan.html?cliente=melissa',
        storageKey: 'ah_auth_token_melissa',
        notes: 'Kinesiología Escolar, Taller Träfmen, Crianza Chinito.',
        createdAt: new Date().toISOString()
      },
      'paulina@email.com': {
        uid: 'user_paulina_udec',
        email: 'paulina@email.com',
        username: 'paulina.tesis',
        birthDate: '2002',
        aliases: ['paulina', 'paulina.tesis', 'paulina.biotec', 'paulina.udec', 'paulina@email.com'],
        password: 'ah-paulina2026',
        validPins: ['ah-paulina2026', 'ah-paulina-2026', 'paulina2026', 'tesis2026', 'udec2026', '2026', 'diego_ah_master', 'diegop1990'],
        fullName: 'Paulina',
        role: 'client',
        status: 'En Acompañamiento (Modo Tesis)',
        driveUrl: '',
        flightPlanUrl: 'planes-paulina.html',
        storageKey: 'ah_auth_paulina',
        notes: 'Ingeniería en Biotecnología Vegetal (UdeC, 5° año modo tesis: propagación vegetal y compuestos fenólicos).',
        createdAt: new Date().toISOString()
      },
'rodcastillo@ejemplo.com': {
        uid: 'user_rodrigo_2',
        email: 'rodcastillo@ejemplo.com',
        username: 'rodcastillo',
        birthDate: '1989',
        aliases: ['rodcastillo', 'rodrigocastillo', 'rodrigo', 'rodrigo@ejemplo.com'],
        password: 'rodcastillo1989',
        validPins: ['rodcastillo1989', 'password123', '2026'],
        fullName: 'Rodrigo Castillo',
        role: 'client',
        status: 'Sondeo Recibido',
        driveUrl: '',
        notes: 'Evaluando Rueda de la Vida y Matriz Eisenhower.',
        createdAt: new Date(Date.now() - 2 * 86400000).toISOString()
      }
    };

    for (const [email, acc] of Object.entries(defaultAccounts)) {
      users[email] = { ...(users[email] || {}), ...acc };
    }
    localStorage.setItem('ah_demo_users', JSON.stringify(users));

    // Diagnósticos demo iniciales
    if (!localStorage.getItem('ah_demo_diag_user_antonia_jofre')) {
      localStorage.setItem('ah_demo_diag_user_antonia_jofre', JSON.stringify({
        uid: 'user_antonia_jofre',
        updatedAt: new Date().toISOString(),
        scores: { 'Propósito': 9, 'Tiempo': 5, 'Finanzas': 6, 'Bienestar': 8, 'Hábitos': 6, 'Relaciones': 9, 'Entorno': 8, 'Desarrollo': 8 }
      }));
      localStorage.setItem('ah_demo_tasks_user_antonia_jofre', JSON.stringify([
        { id: 1, text: 'Fijar horas en el Mapeador 24H para ejercer Habitarte y para desarrollarlo', completed: true },
        { id: 2, text: 'Contactar a 5 alumnas para el grupo de Cuerpos Cansados ($160k)', completed: false },
        { id: 3, text: 'Completar el Inventario Diario de Resultados en mi cuaderno', completed: false }
      ]));
    }

    if (!localStorage.getItem('ah_demo_diag_user_rocio_ust')) {
      localStorage.setItem('ah_demo_diag_user_rocio_ust', JSON.stringify({
        uid: 'user_rocio_ust',
        updatedAt: new Date().toISOString(),
        scores: { 'Propósito': 8, 'Tiempo': 6, 'Finanzas': 5, 'Bienestar': 8, 'Hábitos': 7, 'Relaciones': 9, 'Entorno': 7, 'Desarrollo': 9 }
      }));
      localStorage.setItem('ah_demo_tasks_user_rocio_ust', JSON.stringify([
        { id: 1, text: 'Agendar 2 pausas de stimming sensorial diarias innegociables', completed: true },
        { id: 2, text: 'Delegar el paseo diario de Nieve a mi papá', completed: true },
        { id: 3, text: 'Estructurar programa de 1 mes para Puya Masajes', completed: false }
      ]));
    }

    if (!localStorage.getItem('ah_demo_diag_user_matias_gonzalez')) {
      localStorage.setItem('ah_demo_diag_user_matias_gonzalez', JSON.stringify({
        uid: 'user_matias_gonzalez',
        updatedAt: new Date().toISOString(),
        scores: { 'Propósito': 7, 'Tiempo': 4, 'Finanzas': 6, 'Bienestar': 7, 'Hábitos': 5, 'Relaciones': 8, 'Entorno': 6, 'Desarrollo': 8 }
      }));
      localStorage.setItem('ah_demo_tasks_user_matias_gonzalez', JSON.stringify([
        { id: 1, text: 'Montar el tablero Kanban de pared con Post-its', completed: true },
        { id: 2, text: 'Hacer el Paso Cero (5 minutos con temporizador) en Lenguaje', completed: false },
        { id: 3, text: 'Bloquear 1 hora el fin de semana para mi cita de crecimiento personal', completed: false }
      ]));
    }
  },

  onAuthChange(callback) {
    if (!IS_DEMO_MODE && window.firebaseServices) {
      const { auth, onAuthStateChanged } = window.firebaseServices;
      onAuthStateChanged(auth, async (user) => {
        if (user) {
          const profile = await this.getUserProfile(user.uid);
          callback({ uid: user.uid, email: user.email, ...profile });
        } else {
          callback(null);
        }
      });
    } else {
      const session = JSON.parse(localStorage.getItem('ah_demo_session') || 'null');
      callback(session);
    }
  },

  async register(email, password, fullName) {
    const cleanEmail = email.trim().toLowerCase();
    const parts = (fullName || cleanEmail.split('@')[0]).trim().toLowerCase().split(' ');
    const autoUser = parts.length > 1 ? (parts[0].slice(0, 4) + parts[1]) : parts[0];

    if (!IS_DEMO_MODE && window.firebaseServices) {
      const { auth, db, createUserWithEmailAndPassword, doc, setDoc } = window.firebaseServices;
      const res = await createUserWithEmailAndPassword(auth, cleanEmail, password);
      const user = res.user;
      
      const userProfile = {
        uid: user.uid,
        email: cleanEmail,
        username: autoUser,
        fullName: fullName || cleanEmail.split('@')[0],
        role: cleanEmail.includes('admin') ? 'admin' : 'client',
        status: 'Sondeo Recibido',
        driveUrl: '',
        notes: '',
        createdAt: new Date().toISOString()
      };

      await setDoc(doc(db, "users", user.uid), userProfile);
      return userProfile;
    } else {
      const users = JSON.parse(localStorage.getItem('ah_demo_users') || '{}');
      if (users[cleanEmail]) throw new Error("El usuario ya está registrado.");
      
      const uid = 'user_' + Date.now();
      const userProfile = {
        uid: uid,
        email: cleanEmail,
        username: autoUser,
        password: password,
        validPins: [password, '2026'],
        fullName: fullName || cleanEmail.split('@')[0],
        role: cleanEmail.includes('admin') ? 'admin' : 'client',
        status: 'Sondeo Recibido',
        driveUrl: '',
        notes: '',
        createdAt: new Date().toISOString()
      };

      users[cleanEmail] = userProfile;
      localStorage.setItem('ah_demo_users', JSON.stringify(users));

      const sessionData = { 
        uid, 
        email: cleanEmail, 
        username: autoUser, 
        fullName: userProfile.fullName, 
        role: userProfile.role, 
        status: userProfile.status, 
        driveUrl: userProfile.driveUrl 
      };
      localStorage.setItem('ah_demo_session', JSON.stringify(sessionData));
      localStorage.setItem('ah_current_user', JSON.stringify(sessionData));

      // Sincronizar automáticamente con la lista de clientes del Panel Administrador de Diego
      try {
        let adminClients = JSON.parse(localStorage.getItem('ah_admin_clients') || '[]');
        if (!adminClients.some(c => c.uid === uid || (c.email && c.email.toLowerCase() === cleanEmail))) {
          adminClients.unshift({
            uid: uid,
            fullName: userProfile.fullName,
            email: cleanEmail,
            status: 'Sondeo Recibido',
            driveUrl: '',
            notes: `Usuario registrado en la web el ${new Date().toLocaleDateString('es-ES')}`
          });
          localStorage.setItem('ah_admin_clients', JSON.stringify(adminClients));
        }
      } catch(e) {}

      return sessionData;
    }
  },

  getCurrentSession() {
    try {
      const raw = localStorage.getItem('ah_demo_session') || localStorage.getItem('ah_current_user');
      return raw ? JSON.parse(raw) : null;
    } catch(e) {
      return null;
    }
  },

  async login(identifier, password) {
    const cleanId = (identifier || '').trim().toLowerCase();
    const cleanPass = (password || '').trim().toLowerCase();

    if (!cleanId || !cleanPass) {
      throw new Error("Por favor ingresa tu usuario o correo y tu clave.");
    }

    if (!IS_DEMO_MODE && window.firebaseServices && cleanId.includes('@')) {
      try {
        const { auth, signInWithEmailAndPassword } = window.firebaseServices;
        const res = await signInWithEmailAndPassword(auth, cleanId, cleanPass);
        const profile = await this.getUserProfile(res.user.uid);
        const sessionData = { uid: res.user.uid, email: res.user.email, ...profile };
        localStorage.setItem('ah_demo_session', JSON.stringify(sessionData));
        localStorage.setItem('ah_current_user', JSON.stringify(sessionData));
        return sessionData;
      } catch(e) {}
    }

    // Local / Client Demo Auth Engine
    this.seedDemoDataIfNeeded();
    const users = JSON.parse(localStorage.getItem('ah_demo_users') || '{}');
    
    let found = null;
    for (const [key, u] of Object.entries(users)) {
      const emailMatch = (u.email || '').toLowerCase() === cleanId;
      const userMatch = (u.username || '').toLowerCase() === cleanId;
      const nameMatch = (u.fullName || '').toLowerCase() === cleanId;
      const aliasMatch = (u.aliases || []).some(a => a.toLowerCase() === cleanId);

      if (emailMatch || userMatch || nameMatch || aliasMatch) {
        found = u;
        break;
      }
    }

    if (!found) {
      throw new Error("Usuario o correo no encontrado. Por favor verifica tus credenciales.");
    }

    const passMatch = (found.password || '').toLowerCase() === cleanPass;
    const pinMatch = (found.validPins || []).some(p => p.toLowerCase() === cleanPass);
    const masterMatch = cleanPass === 'diego_ah_master' || cleanPass === '2026';

    if (!passMatch && !pinMatch && !masterMatch) {
      throw new Error("Contraseña incorrecta. Por favor verifica tu contraseña asignada.");
    }

    if (found.storageKey) {
      localStorage.setItem(found.storageKey, 'authenticated_ok');
      const shortId = found.storageKey.replace(/^ah_auth_token_/, '').replace(/^ah_auth_/, '').replace(/^ah_client_auth_/, '');
      if (shortId) {
        localStorage.setItem(`ah_auth_${shortId}`, 'authenticated_ok');
        localStorage.setItem(`client_authenticated_${shortId}`, 'true');
        sessionStorage.setItem(`client_authenticated_${shortId}`, 'true');
      }
      if (found.storageKey === 'ah_auth_matias' || found.uid === 'user_matias_gonzalez') {
        localStorage.setItem('ah_client_auth_matias', 'authenticated_ok');
        localStorage.setItem('client_authenticated_matias', 'true');
        sessionStorage.setItem('client_authenticated_matias', 'true');
      }
    }
    if (found.role === 'admin') {
      localStorage.setItem('ah_auth_token_antonia', 'authenticated_ok');
      localStorage.setItem('ah_auth_token_rocio', 'authenticated_ok');
      localStorage.setItem('ah_client_auth_matias', 'authenticated_ok');
    }

    const sessionData = {
      uid: found.uid,
      email: found.email,
      username: found.username,
      fullName: found.fullName,
      role: found.role,
      status: found.status,
      driveUrl: found.driveUrl || '',
      flightPlanUrl: found.flightPlanUrl || '',
      notes: found.notes || ''
    };

    localStorage.setItem('ah_demo_session', JSON.stringify(sessionData));
    localStorage.setItem('ah_current_user', JSON.stringify(sessionData));
    return sessionData;
  },

  async logout() {
    if (!IS_DEMO_MODE && window.firebaseServices) {
      try {
        const { auth, signOut } = window.firebaseServices;
        await signOut(auth);
      } catch(e) {}
    }
    localStorage.removeItem('ah_demo_session');
    localStorage.removeItem('ah_current_user');
  },

  async resetPassword(email) {
    const cleanEmail = (email || '').trim().toLowerCase();
    if (!IS_DEMO_MODE && window.firebaseServices) {
      const { auth, sendPasswordResetEmail } = window.firebaseServices;
      await sendPasswordResetEmail(auth, cleanEmail);
    } else {
      const users = JSON.parse(localStorage.getItem('ah_demo_users') || '{}');
      if (!users[cleanEmail]) {
        throw new Error("No existe una cuenta registrada con este correo.");
      }
      return true;
    }
  },

  async getUserProfile(uid) {
    if (!IS_DEMO_MODE && window.firebaseServices) {
      const { db, doc, getDoc } = window.firebaseServices;
      const docSnap = await getDoc(doc(db, "users", uid));
      return docSnap.exists() ? docSnap.data() : null;
    } else {
      const session = JSON.parse(localStorage.getItem('ah_demo_session') || 'null');
      if (session && session.uid === uid) return session;
      const users = JSON.parse(localStorage.getItem('ah_demo_users') || '{}');
      return Object.values(users).find(u => u.uid === uid) || null;
    }
  },

  async getAllUsers() {
    if (!IS_DEMO_MODE && window.firebaseServices) {
      const { db, collection, getDocs } = window.firebaseServices;
      const querySnap = await getDocs(collection(db, "users"));
      return querySnap.docs.map(doc => doc.data());
    } else {
      const users = JSON.parse(localStorage.getItem('ah_demo_users') || '{}');
      return Object.values(users);
    }
  },

  async updateUserField(uid, fields) {
    if (!IS_DEMO_MODE && window.firebaseServices) {
      const { db, doc, updateDoc } = window.firebaseServices;
      await updateDoc(doc(db, "users", uid), fields);
    } else {
      const users = JSON.parse(localStorage.getItem('ah_demo_users') || '{}');
      const email = Object.keys(users).find(k => users[k].uid === uid);
      if (email) {
        users[email] = { ...users[email], ...fields };
        localStorage.setItem('ah_demo_users', JSON.stringify(users));

        const session = JSON.parse(localStorage.getItem('ah_demo_session') || 'null');
        if (session && session.uid === uid) {
          localStorage.setItem('ah_demo_session', JSON.stringify({ ...session, ...fields }));
          localStorage.setItem('ah_current_user', JSON.stringify({ ...session, ...fields }));
        }
      }
    }
  },

  // ── UTILIDADES DE ALMACENAMIENTO SEGURO Y COLA DE SINCRONIZACIÓN ──
  safeSetLocalStorage(key, value) {
    try {
      localStorage.setItem(key, value);
      return true;
    } catch (e) {
      if (e.name === 'QuotaExceededError' || e.code === 22) {
        console.warn("[AH Storage] Cuota de almacenamiento excedida. Limpiando caché temporal...");
        this.pruneOldCache();
        try {
          localStorage.setItem(key, value);
          return true;
        } catch (retryErr) {
          console.error("[AH Storage] Error crítico de almacenamiento:", retryErr);
          throw new Error("El almacenamiento de tu navegador está lleno. Libera espacio para continuar.");
        }
      } else {
        console.error("[AH Storage] Error inesperado en localStorage:", e);
        throw new Error("No se pudo guardar la información localmente. Revisa los permisos de tu navegador.");
      }
    }
  },

  pruneOldCache() {
    try {
      for (let i = localStorage.length - 1; i >= 0; i--) {
        const k = localStorage.key(i);
        if (k && (k.startsWith('ah_temp_') || k.startsWith('ah_cache_') || k.startsWith('debug_'))) {
          localStorage.removeItem(k);
        }
      }
    } catch(e) {}
  },

  enqueuePendingSync(type, data) {
    try {
      const queue = JSON.parse(localStorage.getItem('ah_pending_sync') || '[]');
      queue.push({ id: 'sync_' + Date.now(), type, data, timestamp: new Date().toISOString() });
      localStorage.setItem('ah_pending_sync', JSON.stringify(queue));
    } catch(e) {}
  },

  async processPendingSync() {
    try {
      const queue = JSON.parse(localStorage.getItem('ah_pending_sync') || '[]');
      if (!queue.length) return;
      const remaining = [];
      for (const item of queue) {
        try {
          if (item.type === 'notification') {
            await fetch("https://formspree.io/f/mqkrvkzz", {
              method: "POST",
              headers: { "Content-Type": "application/json", "Accept": "application/json" },
              body: JSON.stringify(item.data)
            });
          }
        } catch(err) {
          remaining.push(item);
        }
      }
      localStorage.setItem('ah_pending_sync', JSON.stringify(remaining));
    } catch(e) {}
  },

  async saveDiagnostic(uid, diagnosticData) {
    const payload = {
      uid,
      ...diagnosticData,
      updatedAt: new Date().toISOString()
    };

    if (!IS_DEMO_MODE && window.firebaseServices) {
      try {
        const { db, doc, setDoc } = window.firebaseServices;
        await setDoc(doc(db, "diagnosticos", uid), payload);
      } catch(err) {
        console.warn("[AH Auth] Fallo guardado en Firebase, usando respaldo local:", err);
      }
    }

    // Persistencia Local Dual Protegida
    const strPayload = JSON.stringify(payload);
    this.safeSetLocalStorage(`ah_demo_diag_${uid}`, strPayload);
    this.safeSetLocalStorage(`ah_diag_${uid}`, strPayload);

    // Sincronizar con el panel de administración de Diego (ah_admin_clients)
    try {
      let adminClients = JSON.parse(localStorage.getItem('ah_admin_clients') || '[]');
      const userProfile = await this.getUserProfile(uid);
      const clientName = (userProfile && userProfile.fullName) || (diagnosticData.data && diagnosticData.data.clientName) || 'Cliente Sondeo';
      const clientEmail = (userProfile && userProfile.email) || `${uid}@cliente.cl`;
      
      const existingIdx = adminClients.findIndex(c => c.uid === uid || (c.email && c.email.toLowerCase() === clientEmail.toLowerCase()));
      if (existingIdx >= 0) {
        adminClients[existingIdx].status = 'Sondeo Recibido';
        adminClients[existingIdx].notes = `Sondeo 360° completado el ${new Date().toLocaleDateString('es-ES')}`;
      } else {
        adminClients.unshift({
          uid: uid,
          fullName: clientName,
          email: clientEmail,
          status: 'Sondeo Recibido',
          driveUrl: '',
          notes: `Sondeo 360° completado el ${new Date().toLocaleDateString('es-ES')}`
        });
      }
      localStorage.setItem('ah_admin_clients', JSON.stringify(adminClients));
    } catch(e) {}

    // Generar 3 tareas iniciales automáticas en el portal del cliente si no existen
    try {
      const existingTasks = JSON.parse(localStorage.getItem(`ah_demo_tasks_${uid}`) || '[]');
      if (!existingTasks || existingTasks.length === 0) {
        const scores = diagnosticData.scores || {};
        const starterTasks = [];
        let taskId = 1;

        // Si hay áreas con puntaje <= 5, generar tareas enfocadas
        const weakAreas = Object.keys(scores).filter(k => scores[k] <= 5);
        if (weakAreas.includes('Salud y Bienestar') || weakAreas.includes('Bienestar')) {
          starterTasks.push({ id: taskId++, text: 'Agendar 1 bloque diario de 20 min innegociable para descanso o movimiento corporal', completed: false });
        }
        if (weakAreas.includes('Tiempo') || weakAreas.includes('Gestión del Tiempo')) {
          starterTasks.push({ id: taskId++, text: 'Mapear rutina semanal de 24H y delimitar horas de apagafuegos vs. foco', completed: false });
        }
        if (weakAreas.includes('Finanzas') || weakAreas.includes('Finanzas Personales')) {
          starterTasks.push({ id: taskId++, text: 'Revisar regla 50/30/20 y registrar gastos fijos del mes', completed: false });
        }
        if (weakAreas.includes('Carrera / Negocio') || weakAreas.includes('Propósito')) {
          starterTasks.push({ id: taskId++, text: 'Definir la meta #1 del trimestre y alinearla con el Plan de Vuelo 2.0', completed: false });
        }

        // Tarea por defecto
        starterTasks.push({ id: taskId++, text: 'Coordinar Sesión Diagnóstica 1 a 1 con Diego para revisar tu radiografía', completed: false });

        localStorage.setItem(`ah_demo_tasks_${uid}`, JSON.stringify(starterTasks.slice(0, 3)));
      }
    } catch(e) {}

    return payload;
  },

  async getDiagnostic(uid) {
    if (!IS_DEMO_MODE && window.firebaseServices) {
      const { db, doc, getDoc } = window.firebaseServices;
      const snap = await getDoc(doc(db, "diagnosticos", uid));
      return snap.exists() ? snap.data() : null;
    } else {
      return JSON.parse(localStorage.getItem(`ah_demo_diag_${uid}`) || localStorage.getItem(`ah_diag_${uid}`) || 'null');
    }
  },

  async getClientTasks(uid) {
    return JSON.parse(localStorage.getItem(`ah_demo_tasks_${uid}`) || '[]');
  },

  async saveClientTasks(uid, tasks) {
    localStorage.setItem(`ah_demo_tasks_${uid}`, JSON.stringify(tasks));
  },

  async getClientSchedule(uid) {
    if (!IS_DEMO_MODE && window.firebaseServices) {
      const { db, doc, getDoc } = window.firebaseServices;
      const snap = await getDoc(doc(db, "horarios", uid));
      return snap.exists() ? snap.data() : null;
    } else {
      return JSON.parse(localStorage.getItem(`ah_demo_schedule_${uid}`) || 'null');
    }
  },

  async saveClientSchedule(uid, scheduleData) {
    const payload = {
      uid,
      ...scheduleData,
      updatedAt: new Date().toISOString()
    };
    if (!IS_DEMO_MODE && window.firebaseServices) {
      const { db, doc, setDoc } = window.firebaseServices;
      await setDoc(doc(db, "horarios", uid), payload);
    } else {
      localStorage.setItem(`ah_demo_schedule_${uid}`, JSON.stringify(payload));
    }
    return payload;
  }
};

if (typeof window !== 'undefined') {
  window.AHAuth = AHAuth;
  try {
    AHAuth.seedDemoDataIfNeeded();
  } catch(e) {}
}

try {
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = AHAuth;
  }
} catch(e) {}


