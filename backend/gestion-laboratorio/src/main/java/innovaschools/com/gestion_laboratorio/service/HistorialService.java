package innovaschools.com.gestion_laboratorio.service;

import innovaschools.com.gestion_laboratorio.model.Incidencia;
import innovaschools.com.gestion_laboratorio.model.Mantenimiento;
import innovaschools.com.gestion_laboratorio.model.Prestamo;
import innovaschools.com.gestion_laboratorio.model.Reserva;
import innovaschools.com.gestion_laboratorio.repository.IncidenciaRepository;
import innovaschools.com.gestion_laboratorio.repository.MantenimientoRepository;
import innovaschools.com.gestion_laboratorio.repository.PrestamoRepository;
import innovaschools.com.gestion_laboratorio.repository.ReservaRepository;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Service
public class HistorialService {

    private final PrestamoRepository prestamoRepository;
    private final IncidenciaRepository incidenciaRepository;
    private final MantenimientoRepository mantenimientoRepository;
    private final ReservaRepository reservaRepository;

    public HistorialService(PrestamoRepository prestamoRepository,
                            IncidenciaRepository incidenciaRepository,
                            MantenimientoRepository mantenimientoRepository,
                            ReservaRepository reservaRepository) {
        this.prestamoRepository = prestamoRepository;
        this.incidenciaRepository = incidenciaRepository;
        this.mantenimientoRepository = mantenimientoRepository;
        this.reservaRepository = reservaRepository;
    }

    @SuppressWarnings("unchecked")
    public List<Object> obtenerHistorialEquipo(Integer idEquipo) {
        List<Prestamo> prestamos = prestamoRepository.findAll().stream()
                .filter(p -> idEquipo.equals(p.getId_equipo())).toList();
        List<Mantenimiento> mantenimientos = mantenimientoRepository.findAll().stream()
                .filter(m -> idEquipo.equals(m.getId_equipo())).toList();
        List<Incidencia> incidencias = incidenciaRepository.filtrarIncidencias(idEquipo, null);
        List<Reserva> reservas = reservaRepository.buscarPorEquipo(idEquipo);

        List<Object> eventos = new ArrayList<>();

        for (Prestamo p : prestamos) {
            eventos.add(crearEvento(p.getFecha_salida(), "PRESTAMO_SALIDA",
                    "Préstamo #" + p.getId_prestamo() + " a " + p.getResponsable()));

            if (p.getFecha_devolucion() != null) {
                eventos.add(crearEvento(p.getFecha_devolucion(), "PRESTAMO_DEVOLUCION",
                        "Devolución del préstamo #" + p.getId_prestamo()
                                + " (" + p.getEstado() + ")"));
            }
        }

        for (Incidencia i : incidencias) {
            eventos.add(crearEvento(i.getFecha_reporte(), "INCIDENCIA",
                    "Incidencia #" + i.getId_incidencia() + " [" + i.getSeveridad() + "]: "
                            + i.getDescripcion() + " (" + i.getEstado() + ")"));
        }

        for (Mantenimiento m : mantenimientos) {
            eventos.add(crearEvento(m.getFecha_inicio(), "MANTENIMIENTO_INICIO",
                    "Mantenimiento #" + m.getId_mantenimiento() + " " + m.getTipo()
                            + ": " + m.getMotivo()));

            if (m.getFecha_fin() != null) {
                eventos.add(crearEvento(m.getFecha_fin(), "MANTENIMIENTO_FIN",
                        "Fin del mantenimiento #" + m.getId_mantenimiento()
                                + " (" + m.getEstado() + ")"));
            }
        }

        for (Reserva r : reservas) {
            eventos.add(crearEvento(inicioReserva(r), "RESERVA",
                    "Reserva #" + r.getId_reserva() + " en laboratorio "
                            + r.getLaboratorio() + " (" + r.getEstado() + ")"));
        }

        eventos.sort((a, b) -> {
            Map<String, Object> m1 = (Map<String, Object>) a;
            Map<String, Object> m2 = (Map<String, Object>) b;
            String f1 = String.valueOf(m1.get("fecha"));
            String f2 = String.valueOf(m2.get("fecha"));
            return f2.compareTo(f1);
        });

        return eventos;
    }

    private Map<String, Object> crearEvento(Object fecha, String tipo, String detalle) {
        Map<String, Object> map = new LinkedHashMap<>();
        map.put("fecha", fecha);
        map.put("tipo", tipo);
        map.put("detalle", detalle);
        return map;
    }

    private LocalDateTime inicioReserva(Reserva r) {
        try {
            String hora = r.getHoraInicio().length() == 5 ? r.getHoraInicio() + ":00" : r.getHoraInicio();
            return LocalDateTime.parse(r.getFecha() + "T" + hora);
        } catch (Exception e) {
            return LocalDateTime.now();
        }
    }
}