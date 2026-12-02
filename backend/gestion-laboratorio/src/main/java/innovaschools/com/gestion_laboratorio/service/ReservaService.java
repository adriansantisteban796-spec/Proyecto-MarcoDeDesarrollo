package innovaschools.com.gestion_laboratorio.service;

import innovaschools.com.gestion_laboratorio.model.Equipo;
import innovaschools.com.gestion_laboratorio.model.Reserva;
import innovaschools.com.gestion_laboratorio.repository.EquipoRepository;
import innovaschools.com.gestion_laboratorio.repository.MantenimientoRepository;
import innovaschools.com.gestion_laboratorio.repository.ReservaRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

@Service
public class ReservaService {

    private final ReservaRepository reservaRepository;
    private final EquipoRepository equipoRepository;
    private final MantenimientoRepository mantenimientoRepository;

    public ReservaService(ReservaRepository reservaRepository,
                          EquipoRepository equipoRepository,
                          MantenimientoRepository mantenimientoRepository) {
        this.reservaRepository = reservaRepository;
        this.equipoRepository = equipoRepository;
        this.mantenimientoRepository = mantenimientoRepository;
    }

    public String verificarDisponibilidad(String laboratorio, String fecha, String horaInicio, String horaFin) {
        if (horarioOcupado(laboratorio, fecha, horaInicio, horaFin)) {
            return "Horario no disponible";
        }
        return "Horario disponible";
    }

    public List<Reserva> listarReservas(String estado) {
        if (estado != null && !estado.isBlank()) {
            return reservaRepository.findByEstado(estado);
        }
        return reservaRepository.findAll();
    }

    public Reserva registrarReserva(Reserva reserva) {
        String errorDatos = validarDatos(reserva);
        if (errorDatos != null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, errorDatos);
        }

        if (horarioOcupado(reserva.getLaboratorio(), reserva.getFecha(), reserva.getHoraInicio(), reserva.getHoraFin())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "No se puede registrar. El horario ya está ocupado");
        }

        if (reserva.getId_equipo() != null) {
            String errorEquipo = validarEquipo(reserva.getId_equipo(), reserva.getFecha(), reserva.getHoraInicio(), reserva.getHoraFin());
            if (errorEquipo != null) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, errorEquipo);
            }
        }

        if (reserva.getEstado() == null || reserva.getEstado().isBlank()) {
            reserva.setEstado("PENDIENTE");
        }
        return reservaRepository.save(reserva);
    }

    public Reserva actualizarReserva(Integer id, Reserva detalles) {
        Reserva reserva = reservaRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Reserva no encontrada"));

        String errorDatos = validarDatos(detalles);
        if (errorDatos != null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, errorDatos);
        }

        reserva.setLaboratorio(detalles.getLaboratorio());
        reserva.setFecha(detalles.getFecha());
        reserva.setHoraInicio(detalles.getHoraInicio());
        reserva.setHoraFin(detalles.getHoraFin());
        if (detalles.getEstado() != null && !detalles.getEstado().isBlank()) {
            reserva.setEstado(detalles.getEstado());
        }
        if (detalles.getId_equipo() != null) {
            reserva.setId_equipo(detalles.getId_equipo());
        }

        return reservaRepository.save(reserva);
    }

    public void eliminarReserva(Integer id) {
        if (!reservaRepository.existsById(id)) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Reserva no encontrada");
        }
        reservaRepository.deleteById(id);
    }

    private boolean horarioOcupado(String laboratorio, String fecha, String horaInicio, String horaFin) {
        for (Reserva r : reservaRepository.findByLaboratorioAndFecha(laboratorio, fecha)) {
            if (!"CANCELADA".equalsIgnoreCase(r.getEstado())
                    && horaInicio.compareTo(r.getHoraFin()) < 0
                    && horaFin.compareTo(r.getHoraInicio()) > 0) {
                return true;
            }
        }
        return false;
    }

    private boolean vacio(String texto) {
        return texto == null || texto.isBlank();
    }

    private String validarDatos(Reserva reserva) {
        if (vacio(reserva.getLaboratorio())
                || vacio(reserva.getFecha())
                || vacio(reserva.getHoraInicio())
                || vacio(reserva.getHoraFin())) {
            return "Debe indicar laboratorio, fecha, hora de inicio y hora de fin";
        }

        if (reserva.getHoraInicio().compareTo(reserva.getHoraFin()) >= 0) {
            return "La hora de fin debe ser posterior a la hora de inicio";
        }

        return null;
    }

    private String validarEquipo(Integer idEquipo, String fecha, String horaInicio, String horaFin) {
        if (idEquipo == null) {
            return null;
        }

        Equipo equipo = equipoRepository.findById(idEquipo).orElse(null);
        if (equipo == null) {
            return "El equipo indicado no existe";
        }

        // Si el equipo está bloqueado o en mantenimiento no se puede reservar
        if (equipo.getId_estado() != null && equipo.getId_estado() != 1) {
            return "El equipo no se encuentra disponible para reserva";
        }

        return null;
    }
}