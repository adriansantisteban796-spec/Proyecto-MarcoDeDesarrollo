package innovaschools.com.gestion_laboratorio.service;

import innovaschools.com.gestion_laboratorio.model.Mantenimiento;
import innovaschools.com.gestion_laboratorio.repository.MantenimientoRepository;
import org.springframework.stereotype.Service;
import java.time.LocalDateTime;
import java.util.List;

@Service
public class MantenimientoService {

    private final MantenimientoRepository mantenimientoRepository;

    public MantenimientoService(MantenimientoRepository mantenimientoRepository) {
        this.mantenimientoRepository = mantenimientoRepository;
    }

    public List<Mantenimiento> listarTodos() {
        return mantenimientoRepository.findAll();
    }

    public Mantenimiento programarMantenimiento(Mantenimiento mantenimiento) {
        mantenimiento.setFecha_inicio(LocalDateTime.now());
        mantenimiento.setEstado("PROGRAMADO");
        return mantenimientoRepository.save(mantenimiento);
    }

    public Mantenimiento actualizarMantenimiento(Integer id, Mantenimiento detalles) {
        return mantenimientoRepository.findById(id).map(mant -> {
            mant.setMotivo(detalles.getMotivo());
            mant.setEstado(detalles.getEstado());
            if (detalles.getId_equipo() != null) {
                mant.setId_equipo(detalles.getId_equipo());
            }
            return mantenimientoRepository.save(mant);
        }).orElseThrow(() -> new RuntimeException("Mantenimiento no encontrado"));
    }

    public Mantenimiento finalizarMantenimiento(Integer id) {
        return mantenimientoRepository.findById(id).map(mant -> {
            mant.setFecha_fin(LocalDateTime.now());
            mant.setEstado("FINALIZADO");
            return mantenimientoRepository.save(mant);
        }).orElseThrow(() -> new RuntimeException("Mantenimiento no encontrado"));
    }

    public boolean eliminarMantenimiento(Integer id) {
        if (!mantenimientoRepository.existsById(id)) {
            return false;
        }
        mantenimientoRepository.deleteById(id);
        return true;
    }
}