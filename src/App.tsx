import { useState, useEffect, useRef } from 'react';
import { 
  Play, 
  Pause, 
  RotateCcw, 
  Thermometer, 
  Droplets, 
  Wifi, 
  WifiOff, 
  User, 
  Settings, 
  FileJson, 
  Cpu, 
  Layers, 
  ShieldAlert,
  SlidersHorizontal
} from 'lucide-react';

// Importar clases del Modelo de Dominio (SOLID)
import { TemperatureSensor, HumiditySensor } from './core/sensors';
import { HeatingResistanceRelay } from './core/actuators';
import { MockWiFiClient } from './core/network';
import { TelemetryLogger } from './core/logger';
import { VanillaProductionController } from './core/controller';
import type { UserRole } from './core/interfaces';

export default function App() {
  // Pestaña activa de la interfaz
  const [activeTab, setActiveTab] = useState<'dashboard' | 'solid' | 'specs'>('dashboard');
  
  // Rol de usuario activo
  const [userRole, setUserRole] = useState<UserRole>('OPERATOR');

  // Fuerza actualización del render de React cuando el controlador cambia
  const [, setTickCount] = useState(0);

  // Instancias del Dominio del Sistema (Persistidas en Refs para no destruirse en re-renders)
  const interiorTempSensorRef = useRef(new TemperatureSensor("Temp. Interior", 20.0));
  const exteriorTempSensorRef = useRef(new TemperatureSensor("Temp. Exterior", 22.0));
  const humiditySensorRef = useRef(new HumiditySensor("Humedad Interior", 55.0));
  const heaterRelayRef = useRef(new HeatingResistanceRelay("Relé Calefactor"));
  const wifiClientRef = useRef(new MockWiFiClient());
  const dataLoggerRef = useRef(new TelemetryLogger());

  // Instanciación del Controlador Principal mediante Inyección de Dependencias (DIP)
  const controllerRef = useRef(
    new VanillaProductionController(
      interiorTempSensorRef.current,
      exteriorTempSensorRef.current,
      humiditySensorRef.current,
      heaterRelayRef.current,
      wifiClientRef.current,
      dataLoggerRef.current
    )
  );

  // --- VARIABLES DE SIMULACIÓN Y ENTORNO ---
  const [extTempSlider, setExtTempSlider] = useState(25.0);
  const [extHumiditySlider, setExtHumiditySlider] = useState(60.0);
  const [wifiToggle, setWifiToggle] = useState(true);

  // Modales de calibración (Técnico)
  const [calibrationModal, setCalibrationModal] = useState<{
    open: boolean;
    sensorName: 'interior' | 'humidity';
    currentOffset: number;
    inputValue: string;
  }>({
    open: false,
    sensorName: 'interior',
    currentOffset: 0,
    inputValue: '0'
  });

  // Pestaña activa en el Explorador SOLID
  const [activeSolidPrinciple, setActiveSolidPrinciple] = useState<'srp' | 'ocp' | 'lsp' | 'isp' | 'dip'>('srp');

  // Inicialización y ciclo de simulación
  useEffect(() => {
    const controller = controllerRef.current;

    // Suscribir React a eventos del controlador
    const unsubscribe = controller.subscribe(() => {
      setTickCount((prev) => prev + 1);
    });

    // Bucle del simulador físico y de lógica (1 tick por segundo)
    const interval = setInterval(() => {
      const isHeaterOn = heaterRelayRef.current.isOn();
      const extTemp = exteriorTempSensorRef.current.read();
      const extHum = extHumiditySlider;

      // 1. Simulación Termodinámica de la Cámara de Vainilla
      let intTemp = interiorTempSensorRef.current.getRawValue();
      let intHum = humiditySensorRef.current.getRawValue();

      if (isHeaterOn) {
        // Si el calefactor está prendido, la temperatura sube rápidamente (~1.2°C por tick)
        intTemp += 1.2;
      } else {
        // Si está apagado, tiende gradualmente al equilibrio con la temperatura exterior (disipación térmica)
        intTemp += (extTemp - intTemp) * 0.08;
      }

      // La humedad de la cámara tiende a regularse lentamente hacia el ambiente exterior,
      // pero en fases húmedas (Escaldado/Sudado) se asume humedad intrínseca alta debido al vapor.
      const currentPhaseName = controller.getActivePhase().name;
      let targetHumidityBase = extHum;
      if (currentPhaseName.includes("Escaldado")) targetHumidityBase = 88.0;
      else if (currentPhaseName.includes("Sudado")) targetHumidityBase = 78.0;
      
      intHum += (targetHumidityBase - intHum) * 0.12;

      // Limitar decimales y establecer los nuevos valores crudos de simulación física en los sensores
      interiorTempSensorRef.current.setRawValue(Math.round(intTemp * 10) / 10);
      humiditySensorRef.current.setRawValue(Math.round(intHum * 10) / 10);

      // 2. Correr ciclo del controlador
      controller.tick();
    }, 1000);

    return () => {
      clearInterval(interval);
      unsubscribe();
    };
  }, [extHumiditySlider]);

  // Actualizar sensores físicos cuando el usuario mueve los sliders de ambiente
  useEffect(() => {
    exteriorTempSensorRef.current.setRawValue(extTempSlider);
  }, [extTempSlider]);

  // Manejar el toggle de WiFi y comunicarlo al cliente
  useEffect(() => {
    if (wifiToggle) {
      wifiClientRef.current.connect();
    } else {
      wifiClientRef.current.disconnect();
    }
  }, [wifiToggle]);

  const handleStartStop = () => {
    const controller = controllerRef.current;
    if (controller.isSystemRunning()) {
      controller.stop();
    } else {
      controller.start();
    }
  };

  const handleReset = () => {
    controllerRef.current.reset();
  };

  const handleJumpPhase = (index: number) => {
    if (userRole === 'TECHNICIAN') {
      controllerRef.current.jumpToPhase(index);
    }
  };

  const openCalibration = (sensor: 'interior' | 'humidity') => {
    if (userRole !== 'TECHNICIAN') return;
    const currentOffset = sensor === 'interior' 
      ? interiorTempSensorRef.current.getOffset() 
      : humiditySensorRef.current.getOffset();

    setCalibrationModal({
      open: true,
      sensorName: sensor,
      currentOffset,
      inputValue: currentOffset.toString()
    });
  };

  const applyCalibration = () => {
    const offset = parseFloat(calibrationModal.inputValue) || 0;
    if (calibrationModal.sensorName === 'interior') {
      interiorTempSensorRef.current.calibrate(offset);
    } else {
      humiditySensorRef.current.calibrate(offset);
    }
    setCalibrationModal(prev => ({ ...prev, open: false }));
    dataLoggerRef.current.log({
      timestamp: new Date().toISOString(),
      level: 'WARNING',
      phase: controllerRef.current.getActivePhase().name,
      message: `[Calibración] Sensor de ${calibrationModal.sensorName === 'interior' ? 'Temperatura' : 'Humedad'} calibrado con offset: ${offset}`,
      interiorTemp: interiorTempSensorRef.current.read(),
      exteriorTemp: exteriorTempSensorRef.current.read(),
      humidity: humiditySensorRef.current.read(),
      heaterStatus: heaterRelayRef.current.isOn(),
      wifiStatus: wifiClientRef.current.isConnected(),
      savedOffline: !wifiClientRef.current.isConnected()
    });
  };

  const handleHeaterOverride = (state: boolean | null) => {
    if (userRole === 'TECHNICIAN') {
      heaterRelayRef.current.setManualOverride(state);
    }
  };

  // Exportar logs a JSON
  const downloadLogs = () => {
    const logs = dataLoggerRef.current.getLogs();
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(logs, null, 2));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute("href", dataStr);
    downloadAnchor.setAttribute("download", `telemetria_vainilla_${new Date().toISOString().slice(0,10)}.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
  };

  const clearLogs = () => {
    dataLoggerRef.current.clear();
    setTickCount(prev => prev + 1); // Forzar actualización visual
  };

  // Referencias a los componentes de datos activos
  const controller = controllerRef.current;
  const activePhase = controller.getActivePhase();
  const currentPhaseIndex = controller.getActivePhaseIndex();
  const isRunning = controller.isSystemRunning();
  const logs = dataLoggerRef.current.getLogs();

  return (
    <div className="app-container">
      {/* CABECERA PREMIUM */}
      <header className="header">
        <div className="brand-section">
          <span className="brand-logo">🍂</span>
          <div className="brand-title">
            <h1>Sistema Vainilla Gold</h1>
            <p>Controlador de Curado de Máxima Calidad</p>
          </div>
        </div>

        {/* Cambiador de Roles de Usuario */}
        <div className="role-switcher-container">
          <button 
            className={`role-button ${userRole === 'OPERATOR' ? 'active' : ''}`}
            onClick={() => setUserRole('OPERATOR')}
          >
            <User size={15} /> Operador
          </button>
          <button 
            className={`role-button ${userRole === 'TECHNICIAN' ? 'active' : ''}`}
            onClick={() => setUserRole('TECHNICIAN')}
          >
            <Settings size={15} /> Técnico
          </button>
        </div>
      </header>

      {/* PESTAÑAS DE NAVEGACIÓN */}
      <nav className="tabs-navigation">
        <button 
          className={`tab-nav-button ${activeTab === 'dashboard' ? 'active' : ''}`}
          onClick={() => setActiveTab('dashboard')}
        >
          <Cpu size={16} /> Panel de Control
        </button>
        <button 
          className={`tab-nav-button ${activeTab === 'solid' ? 'active' : ''}`}
          onClick={() => setActiveTab('solid')}
        >
          <Layers size={16} /> Explorador SOLID (UML)
        </button>
        <button 
          className={`tab-nav-button ${activeTab === 'specs' ? 'active' : ''}`}
          onClick={() => setActiveTab('specs')}
        >
          <ShieldAlert size={16} /> Requisitos del Sistema
        </button>
      </nav>

      {/* CONTENIDO DE LA PESTAÑA SELECCIONADA */}
      {activeTab === 'dashboard' && (
        <div className="dashboard-grid">
          {/* COLUMNA IZQUIERDA: CONTROLADORES, SENSORES Y CÁMARA */}
          <div className="column">
            
            {/* PANEL DE CONTROL CENTRAL */}
            <div className="glass-card">
              <div className="card-title">
                <h2>📊 Consola de Operación</h2>
                <div className="card-actions">
                  <button 
                    onClick={handleStartStop}
                    className={`btn ${isRunning ? 'btn-danger' : 'btn-primary'}`}
                  >
                    {isRunning ? (
                      <>
                        <Pause size={15} /> Detener Proceso
                      </>
                    ) : (
                      <>
                        <Play size={15} /> Iniciar Secuencia
                      </>
                    )}
                  </button>
                  <button onClick={handleReset} className="btn btn-secondary">
                    <RotateCcw size={15} /> Reiniciar
                  </button>
                </div>
              </div>

              {/* Métrica general del paso actual */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.9rem' }}>
                  <span style={{ color: 'var(--text-secondary)' }}>Fase Activa:</span>
                  <span style={{ color: 'var(--accent-gold)', fontWeight: 600 }}>{activePhase.name}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem' }}>
                  <span style={{ color: 'var(--text-muted)' }}>Progreso de Fase:</span>
                  <span>{controller.getElapsedSeconds()}s / {activePhase.durationSeconds}s</span>
                </div>
                <div style={{ width: '100%', height: '6px', background: 'rgba(255,255,255,0.05)', borderRadius: '3px', position: 'relative', overflow: 'hidden' }}>
                  <div 
                    style={{ 
                      width: `${(controller.getElapsedSeconds() / activePhase.durationSeconds) * 100}%`,
                      height: '100%',
                      background: 'var(--accent-gold)',
                      transition: 'width 0.5s ease'
                    }} 
                  />
                </div>
              </div>

              {/* MEDIDORES / METRICAS DE LOS SENSORES */}
              <div className="metrics-row">
                {/* Temp Interior */}
                <div className="metric-card">
                  <div className="metric-header">
                    <span>Temp. Interior</span>
                    <Thermometer size={14} style={{ color: 'var(--accent-gold)' }} />
                  </div>
                  <div className="metric-value">
                    {interiorTempSensorRef.current.read()}°C
                  </div>
                  <div className="metric-range">
                    Meta: {activePhase.targetTempRange.min}°C - {activePhase.targetTempRange.max}°C
                  </div>
                  <div className="metric-footer">
                    <span className="calibration-badge">Offset: {interiorTempSensorRef.current.getOffset()}</span>
                    {userRole === 'TECHNICIAN' && (
                      <button onClick={() => openCalibration('interior')} className="calibrate-btn">
                        Calibrar
                      </button>
                    )}
                  </div>
                </div>

                {/* Humedad */}
                <div className="metric-card">
                  <div className="metric-header">
                    <span>Humedad Cámara</span>
                    <Droplets size={14} style={{ color: '#60a5fa' }} />
                  </div>
                  <div className="metric-value" style={{ color: '#60a5fa' }}>
                    {humiditySensorRef.current.read()}%
                  </div>
                  <div className="metric-range">
                    Meta: {activePhase.targetHumidityRange.min}% - {activePhase.targetHumidityRange.max}%
                  </div>
                  <div className="metric-footer">
                    <span className="calibration-badge">Offset: {humiditySensorRef.current.getOffset()}</span>
                    {userRole === 'TECHNICIAN' && (
                      <button onClick={() => openCalibration('humidity')} className="calibrate-btn">
                        Calibrar
                      </button>
                    )}
                  </div>
                </div>

                {/* Temp Exterior */}
                <div className="metric-card">
                  <div className="metric-header">
                    <span>Temp. Exterior</span>
                    <Thermometer size={14} style={{ color: 'var(--text-muted)' }} />
                  </div>
                  <div className="metric-value" style={{ color: 'var(--text-secondary)' }}>
                    {exteriorTempSensorRef.current.read()}°C
                  </div>
                  <div className="metric-range">
                    Lectura Ambiental
                  </div>
                  <div className="metric-footer">
                    <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Sin offset</span>
                  </div>
                </div>
              </div>
            </div>

            {/* CÁMARA VISUAL SIMULADA */}
            <div className="glass-card">
              <div className="card-title">
                <h2>🔥 Cámara de Curado Simulada</h2>
                <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                  <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Relé:</span>
                  <span className={`step-status-tag ${heaterRelayRef.current.isOn() ? 'active' : ''}`} style={{ color: heaterRelayRef.current.isOn() ? 'var(--color-heating)' : 'var(--text-muted)' }}>
                    {heaterRelayRef.current.isOn() ? 'ENCENDIDO' : 'APAGADO'}
                  </span>
                </div>
              </div>

              {/* Representación visual de la cámara */}
              <div className={`chamber-outer ${heaterRelayRef.current.isOn() ? 'heating-active' : ''} phase-${currentPhaseIndex}`}>
                <div className="chamber-header">
                  <div className="chamber-status-pill">
                    <span className={`status-dot ${heaterRelayRef.current.isOn() ? 'active' : 'idle'}`}></span>
                    <span>Cámara Térmica Hermética</span>
                  </div>
                  <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                    {activePhase.name.split(" ")[0]}
                  </div>
                </div>

                {/* Modelo de Vaina de Vainilla */}
                <div className="vanilla-pod-model">
                  <div className="pod-graphic"></div>
                </div>

                {/* Resistencia Calefactora */}
                <div className="heating-element-container">
                  <div className="heating-coil"></div>
                </div>

                {/* Ondas de calor (si el relé está encendido) */}
                <div className="heat-wave heat-wave-1"></div>
                <div className="heat-wave heat-wave-2"></div>
                <div className="heat-wave heat-wave-3"></div>
              </div>

              {/* Controles de Técnico Manual Bypass */}
              {userRole === 'TECHNICIAN' && (
                <div className="simulation-controls-box" style={{ borderColor: 'rgba(245,158,11,0.2)' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--color-warning)', fontSize: '0.85rem', fontWeight: 600 }}>
                    <ShieldAlert size={16} /> Control Técnico Manual de Relé
                  </div>
                  <div style={{ display: 'flex', gap: '0.5rem' }}>
                    <button 
                      onClick={() => handleHeaterOverride(true)}
                      className={`btn ${heaterRelayRef.current.isManualOverride() && heaterRelayRef.current.isOn() ? 'btn-primary' : 'btn-secondary'}`}
                      style={{ flex: 1, backgroundColor: heaterRelayRef.current.isManualOverride() && heaterRelayRef.current.isOn() ? 'var(--color-heating)' : '' }}
                    >
                      Forzar Encendido (Relé ON)
                    </button>
                    <button 
                      onClick={() => handleHeaterOverride(false)}
                      className={`btn ${heaterRelayRef.current.isManualOverride() && !heaterRelayRef.current.isOn() ? 'btn-danger' : 'btn-secondary'}`}
                      style={{ flex: 1 }}
                    >
                      Forzar Apagado (Relé OFF)
                    </button>
                    <button 
                      onClick={() => handleHeaterOverride(null)}
                      className="btn btn-secondary"
                      style={{ flex: 1 }}
                      disabled={!heaterRelayRef.current.isManualOverride()}
                    >
                      Restablecer Control Automático
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* COLUMNA DERECHA: PARAMETROS CLIMÁTICOS, WIFI, SECUENCIA Y LOGS */}
          <div className="column">
            
            {/* SECUENCIA DE PASOS */}
            <div className="glass-card">
              <div className="card-title">
                <h2>🔄 Secuencia del Proceso</h2>
              </div>
              <div className="phases-timeline">
                {controller.getSequence().map((phase, idx) => (
                  <div 
                    key={idx}
                    className={`timeline-step ${idx === currentPhaseIndex ? 'active' : ''} ${idx < currentPhaseIndex ? 'completed' : ''}`}
                    onClick={() => handleJumpPhase(idx)}
                    style={{ cursor: userRole === 'TECHNICIAN' ? 'pointer' : 'default' }}
                  >
                    <div className="step-indicator">
                      {idx + 1}
                    </div>
                    <div className="step-info">
                      <div className="step-name">{phase.name}</div>
                      <div className="step-duration">
                        Objetivos: {phase.targetTempRange.min}-{phase.targetTempRange.max}°C | Duración: {phase.durationSeconds}s
                      </div>
                    </div>
                    <div>
                      <span className="step-status-tag">
                        {idx === currentPhaseIndex ? 'PROCESANDO' : idx < currentPhaseIndex ? 'COMPLETO' : 'ESPERA'}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
              {userRole === 'TECHNICIAN' && (
                <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', textAlign: 'center' }}>
                  💡 Como Técnico, haz clic en una fase para forzar un salto de secuencia.
                </p>
              )}
            </div>

            {/* CONECTIVIDAD WIFI Y TELEMETRÍA */}
            <div className="glass-card">
              <div className="card-title">
                <h2>📡 Transferencia de Datos & Red</h2>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                  {wifiToggle ? (
                    <Wifi size={16} className="saving-cloud" />
                  ) : (
                    <WifiOff size={16} className="saving-local" />
                  )}
                  <span style={{ fontSize: '0.75rem', color: wifiToggle ? 'var(--color-success)' : 'var(--color-warning)' }}>
                    {wifiToggle ? 'CONECTADO' : 'OFFLINE'}
                  </span>
                </div>
              </div>

              {/* Simulación de Controles de Red */}
              <div className="simulation-controls-box">
                <div className="switch-group">
                  <span className="switch-label">
                    <Wifi size={14} /> Red WiFi Local del Dispositivo
                  </span>
                  <label className="switch-control">
                    <input 
                      type="checkbox" 
                      checked={wifiToggle}
                      onChange={(e) => setWifiToggle(e.target.checked)}
                    />
                    <span className="switch-slider"></span>
                  </label>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                  <span>Cola de Historial Offline:</span>
                  <span className={controller.getOfflineBufferCount() > 0 ? 'saving-local' : ''} style={{ fontWeight: 600 }}>
                    {controller.getOfflineBufferCount()} registros
                  </span>
                </div>
                {controller.getOfflineBufferCount() > 0 && !wifiToggle && (
                  <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                    ⚠️ Los datos se están guardando localmente en el búfer por falta de WiFi. Reconéctate para iniciar transferencia de datos.
                  </p>
                )}
              </div>

              {/* AJUSTES SIMULADOS DE AMBIENTE */}
              <div className="simulation-controls-box">
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-secondary)' }}>
                  <SlidersHorizontal size={14} /> Simular Entorno Físico (Ambiente)
                </div>
                <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                  Ajusta los controles deslizantes para cambiar las variables externas a la cámara y ver el lazo cerrado de control responder.
                </p>

                {/* Slider Temp Externa */}
                <div className="slider-group">
                  <div className="slider-header">
                    <span className="slider-label">Temp. Exterior</span>
                    <span className="slider-value">{extTempSlider}°C</span>
                  </div>
                  <input 
                    type="range" 
                    min="5" 
                    max="50" 
                    step="0.5"
                    className="range-input"
                    value={extTempSlider}
                    onChange={(e) => setExtTempSlider(parseFloat(e.target.value))}
                  />
                </div>

                {/* Slider Humedad Externa */}
                <div className="slider-group">
                  <div className="slider-header">
                    <span className="slider-label">Humedad Ambiente</span>
                    <span className="slider-value">{extHumiditySlider}%</span>
                  </div>
                  <input 
                    type="range" 
                    min="10" 
                    max="99" 
                    step="1"
                    className="range-input"
                    value={extHumiditySlider}
                    onChange={(e) => setExtHumiditySlider(parseFloat(e.target.value))}
                  />
                </div>
              </div>
            </div>

            {/* HISTORIAL Y LOGGER VIVO */}
            <div className="glass-card">
              <div className="card-title">
                <h2>📜 Registro de Telemetría (Logger)</h2>
                <div className="card-actions">
                  <button onClick={downloadLogs} className="btn btn-secondary" style={{ padding: '0.35rem 0.75rem', fontSize: '0.75rem' }}>
                    <FileJson size={13} /> Exportar JSON
                  </button>
                  <button onClick={clearLogs} className="btn btn-danger" style={{ padding: '0.35rem 0.75rem', fontSize: '0.75rem' }}>
                    Limpiar
                  </button>
                </div>
              </div>

              {/* Consola interactiva */}
              <div className="console-container">
                <div className="console-header">
                  <span>DISPOSITIVO TELEMETRY CONSOLE</span>
                  <span>{logs.length} entradas</span>
                </div>
                <div className="console-body">
                  {logs.length === 0 ? (
                    <div style={{ color: 'var(--text-muted)', textAlign: 'center', padding: '2rem' }}>
                      Sin telemetría. Haz clic en "Iniciar Secuencia".
                    </div>
                  ) : (
                    logs.slice(0, 50).map((log, index) => (
                      <div key={index} className="console-line">
                        <span className="line-timestamp">{log.timestamp.slice(11, 19)}</span>
                        <span className="line-phase">[{log.phase.split(" ")[0]}]</span>
                        <span className={`line-msg ${log.level}`}>{log.message}</span>
                        <span className="line-saving-status">
                          {log.savedOffline ? (
                            <span className="saving-local">💾 Local</span>
                          ) : (
                            <span className="saving-cloud">☁️ Nube</span>
                          )}
                        </span>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>

          </div>
        </div>
      )}

      {/* PESTAÑA: EXPLORADOR SOLID */}
      {activeTab === 'solid' && (
        <div className="glass-card solid-container">
          <div className="card-title">
            <h2>💎 Implementación de Principios SOLID en el Sistema</h2>
            <div className="solid-badge">POO y TypeScript</div>
          </div>
          
          <div className="solid-grid">
            {/* Menú de principios */}
            <div className="solid-menu">
              <button 
                className={`solid-menu-btn ${activeSolidPrinciple === 'srp' ? 'active' : ''}`}
                onClick={() => setActiveSolidPrinciple('srp')}
              >
                1. SRP - Responsabilidad Única
              </button>
              <button 
                className={`solid-menu-btn ${activeSolidPrinciple === 'ocp' ? 'active' : ''}`}
                onClick={() => setActiveSolidPrinciple('ocp')}
              >
                2. OCP - Abierto / Cerrado
              </button>
              <button 
                className={`solid-menu-btn ${activeSolidPrinciple === 'lsp' ? 'active' : ''}`}
                onClick={() => setActiveSolidPrinciple('lsp')}
              >
                3. LSP - Sustitución de Liskov
              </button>
              <button 
                className={`solid-menu-btn ${activeSolidPrinciple === 'isp' ? 'active' : ''}`}
                onClick={() => setActiveSolidPrinciple('isp')}
              >
                4. ISP - Segregación Interfaces
              </button>
              <button 
                className={`solid-menu-btn ${activeSolidPrinciple === 'dip' ? 'active' : ''}`}
                onClick={() => setActiveSolidPrinciple('dip')}
              >
                5. DIP - Inversión Dependencias
              </button>
            </div>

            {/* Detalle del principio activo */}
            <div className="solid-detail-panel">
              {activeSolidPrinciple === 'srp' && (
                <>
                  <h3>SRP: Single Responsibility Principle</h3>
                  <div className="solid-explanation">
                    <p><strong>Definición:</strong> Una clase debe tener una sola razón para cambiar, lo que significa que debe realizar una única responsabilidad.</p>
                    <p><strong>Cómo se aplica aquí:</strong></p>
                    <ul>
                      <li><code>Sensor</code>: Se encarga pura y exclusivamente de medir y almacenar los valores ambientales. No sabe nada de controladores, red ni pantallas.</li>
                      <li><code>HeatingResistanceRelay</code>: Administra la conmutación eléctrica del actuador calefactor. No decide cuándo prenderse, solo ejecuta la orden.</li>
                      <li><code>TelemetryLogger</code>: Controla el buffer local y almacenamiento de telemetría de forma independiente de la red.</li>
                      <li><code>MockWiFiClient</code>: Realiza la conectividad de red y transmisión.</li>
                    </ul>
                  </div>
                  <h4>Estructura del Sensor en <code>sensors.ts</code>:</h4>
                  <pre className="solid-code-block">
{`export abstract class Sensor implements ISensor<number> {
  protected name: string;
  protected rawValue: number;
  protected offset: number = 0;

  public read(): number {
    return Math.round((this.rawValue + this.offset) * 10) / 10;
  }
  public calibrate(offset: number): void {
    this.offset = offset;
  }
}`}
                  </pre>
                </>
              )}

              {activeSolidPrinciple === 'ocp' && (
                <>
                  <h3>OCP: Open/Closed Principle</h3>
                  <div className="solid-explanation">
                    <p><strong>Definición:</strong> Las entidades de software deben estar abiertas para la extensión pero cerradas para la modificación.</p>
                    <p><strong>Cómo se aplica aquí:</strong> Las etapas del proceso de producción (Escaldado, Sudado, Secado, Afinado) implementan la interfaz <code>IProcessingPhase</code>. Si necesitamos agregar un nuevo método de secado mecánico o una quinta etapa de "Clasificación por Tamaño", podemos simplemente añadir una nueva clase sin modificar el bucle principal de control de <code>VanillaProductionController</code>.</p>
                  </div>
                  <h4>Definición de Etapas en <code>phases.ts</code>:</h4>
                  <pre className="solid-code-block">
{`export interface IProcessingPhase {
  name: string;
  targetTempRange: Range;
  targetHumidityRange: Range;
  durationSeconds: number;
  execute(context: IProcessContext): void;
}

export class EscaldadoPhase extends CuringPhase {
  public name = "Escaldado (Blanching)";
  public targetTempRange = { min: 65, max: 75 };
  public targetHumidityRange = { min: 80, max: 95 };
  public durationSeconds = 30;
}`}
                  </pre>
                </>
              )}

              {activeSolidPrinciple === 'lsp' && (
                <>
                  <h3>LSP: Liskov Substitution Principle</h3>
                  <div className="solid-explanation">
                    <p><strong>Definición:</strong> Los subtipos deben ser sustituibles por sus tipos base sin alterar la correctitud del programa.</p>
                    <p><strong>Cómo se aplica aquí:</strong> Los sensores concretos <code>TemperatureSensor</code> y <code>HumiditySensor</code> heredan de la clase base abstracta <code>Sensor</code>, la cual a su vez implementa <code>ISensor&lt;number&gt;</code>. En el bucle de control del controlador de producción, todas las lecturas se hacen de manera genérica usando <code>sensor.read()</code> sin necesidad de hacer castings de tipos o verificar cuál sensor es de qué clase.</p>
                  </div>
                  <h4>Herencia e Implementación en <code>sensors.ts</code>:</h4>
                  <pre className="solid-code-block">
{`export class TemperatureSensor extends Sensor {
  constructor(name: string, initialTempCelsius: number) {
    super(name, initialTempCelsius);
  }
}

export class HumiditySensor extends Sensor {
  // Sobrescribe para asegurar límites físicos (0-100%)
  public override read(): number {
    const calibrated = super.read();
    return Math.max(0, Math.min(100, calibrated));
  }
}`}
                  </pre>
                </>
              )}

              {activeSolidPrinciple === 'isp' && (
                <>
                  <h3>ISP: Interface Segregation Principle</h3>
                  <div className="solid-explanation">
                    <p><strong>Definición:</strong> Ningún cliente debe verse obligado a depender de interfaces que no utiliza.</p>
                    <p><strong>Cómo se aplica aquí:</strong> En lugar de crear una interfaz gigante "IDispositivo" que tenga métodos para calibrar, cambiar relés, conectar WiFi y guardar logs, creamos interfaces pequeñas y cohesivas: <code>ISensor</code>, <code>IActuator</code>, <code>IWiFiClient</code> e <code>IDataLogger</code>. Esto asegura que la resistencia de calefacción no tenga que implementar código para WiFi, ni el sensor tenga que simular encendido de relé.</p>
                  </div>
                  <h4>Interfaces Segregadas en <code>interfaces.ts</code>:</h4>
                  <pre className="solid-code-block">
{`export interface ISensor<T = number> {
  read(): T;
  getName(): string;
  calibrate(offset: number): void;
}

export interface IActuator {
  turnOn(): void;
  turnOff(): void;
  isOn(): boolean;
  getName(): string;
}`}
                  </pre>
                </>
              )}

              {activeSolidPrinciple === 'dip' && (
                <>
                  <h3>DIP: Dependency Inversion Principle</h3>
                  <div className="solid-explanation">
                    <p><strong>Definición:</strong> Módulos de alto nivel no deben depender de módulos de bajo nivel. Ambos deben depender de abstracciones.</p>
                    <p><strong>Cómo se aplica aquí:</strong> <code>VanillaProductionController</code> (módulo de alto nivel) no instancia directamente ningún sensor físico ni el cliente WiFi de producción. En cambio, depende de las interfaces abstractas (<code>ISensor</code>, <code>IActuator</code>, etc.) que se le <strong>inyectan por el constructor</strong>. Esto nos permite conectar el controlador de producción a un simulador de frontend (bajo nivel inyectado) o a hardware IoT real (como un pin GPIO en ESP32/Node.js) sin alterar la lógica de negocio.</p>
                  </div>
                  <h4>Inyección de Dependencias en <code>controller.ts</code>:</h4>
                  <pre className="solid-code-block">
{`export class VanillaProductionController {
  constructor(
    interiorTemp: ISensor,
    exteriorTemp: ISensor,
    humidity: ISensor,
    heaterRelay: IActuator,
    wifiClient: IWiFiClient,
    dataLogger: IDataLogger
  ) {
    this.interiorTempSensor = interiorTemp;
    this.exteriorTempSensor = exteriorTemp;
    this.humiditySensor = humidity;
    this.heaterRelay = heaterRelay;
    this.wifiClient = wifiClient;
    this.dataLogger = dataLogger;
  }
}`}
                  </pre>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {/* PESTAÑA: ESPECIFICACIONES / REQUISITOS */}
      {activeTab === 'specs' && (
        <div className="glass-card">
          <div className="card-title">
            <h2>📋 Relevamiento de Requisitos del Sistema</h2>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
            <div>
              <h3 style={{ color: 'var(--accent-gold)', marginBottom: '0.5rem' }}>Requisitos Funcionales (¿Qué hace el sistema?)</h3>
              <ul style={{ paddingLeft: '1.5rem', display: 'flex', flexDirection: 'column', gap: '0.5rem', fontSize: '0.9rem', color: 'var(--text-secondary)' }}>
                <li><strong>Monitoreo Climático en Lazo Cerrado:</strong> Lectura continua de la temperatura interior, exterior y humedad para guiar las acciones del calentador térmico.</li>
                <li><strong>Control Automático Histerético:</strong> Activación autónoma de la resistencia calefactora mediante el relé cuando la temperatura cae por debajo del valor mínimo ideal de la fase activa, desactivándola al alcanzar el máximo ideal.</li>
                <li><strong>Orquestación de Secuencia de Curado:</strong> Avance automático paso a paso entre las fases críticas de Escaldado, Sudado, Secado y Afinado tras completarse el tiempo de simulación definido.</li>
                <li><strong>Resiliencia a Desconexión WiFi:</strong> Capacidad de almacenar logs en una caché offline local de seguridad de forma instantánea al desconectarse el WiFi, transmitiéndolos (flushing) automáticamente al servidor remoto de telemetría en la nube una vez restaurada la red.</li>
                <li><strong>Calibración de Precisión:</strong> Modificación de offsets correctores de los sensores por parte del rol Técnico para compensar desviaciones físicas o envejecimiento de sensores.</li>
                <li><strong>Anulación de Seguridad (Override):</strong> Control forzado manual sobre los relés de potencia para propósitos de prueba de estrés.</li>
              </ul>
            </div>

            <hr style={{ borderColor: 'var(--border-glass)' }} />

            <div>
              <h3 style={{ color: 'var(--accent-gold)', marginBottom: '0.5rem' }}>Requisitos No Funcionales (¿Cómo debe comportarse?)</h3>
              <ul style={{ paddingLeft: '1.5rem', display: 'flex', flexDirection: 'column', gap: '0.5rem', fontSize: '0.9rem', color: 'var(--text-secondary)' }}>
                <li><strong>Extensibilidad y SOLID:</strong> Aislamiento completo de componentes periféricos (sensores, actuadores, red) mediante inyección de constructor para permitir cambios de infraestructura (ej. pasar de mock de navegador a hardware físico real) sin reescribir lógica del controlador.</li>
                <li><strong>Rendimiento en Tiempo Real:</strong> Ejecución y simulación física de la termodinámica de la cámara con latencias de cómputo menores a 2ms, actualizando el renderizado de la UI de forma fluida.</li>
                <li><strong>Estética Visual de Vanguardia (Aesthetics):</strong> Diseño translúcido con efecto vidrio (Glassmorphism), fuentes importadas de alta gama (Outfit), indicadores de brillo dinámicos y transiciones visuales agradables a 60 FPS.</li>
                <li><strong>Mantenibilidad de Código:</strong> Tipado de dominio e interfaces TypeScript estrictas que previenen bugs en tiempo de desarrollo.</li>
              </ul>
            </div>
          </div>
        </div>
      )}

      {/* MODAL DE CALIBRACIÓN (TÉCNICO) */}
      {calibrationModal.open && (
        <div className="modal-overlay">
          <div className="modal-content">
            <h3 className="modal-header">🔧 Calibrar Sensor de {calibrationModal.sensorName === 'interior' ? 'Temperatura' : 'Humedad'}</h3>
            <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
              Ingresa el offset de calibración (positivo o negativo) para ajustar el sensor. Este valor se sumará algebraicamente al valor de lectura crudo.
            </p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
              <label style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Offset Actual: {calibrationModal.currentOffset}</label>
              <input 
                type="number" 
                step="0.1"
                className="modal-input" 
                value={calibrationModal.inputValue}
                onChange={(e) => setCalibrationModal(prev => ({ ...prev, inputValue: e.target.value }))}
                placeholder="Ej. -1.5 o 0.8"
              />
            </div>
            <div className="modal-actions">
              <button 
                onClick={() => setCalibrationModal(prev => ({ ...prev, open: false }))} 
                className="btn btn-secondary"
              >
                Cancelar
              </button>
              <button 
                onClick={applyCalibration} 
                className="btn btn-primary"
              >
                Aplicar Ajuste
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
