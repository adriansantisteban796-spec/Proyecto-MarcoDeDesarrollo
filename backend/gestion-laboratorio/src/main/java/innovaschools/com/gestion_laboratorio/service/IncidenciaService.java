package innovaschools.com.gestion_laboratorio.service;

import innovaschools.com.gestion_laboratorio.model.Incidencia;
import innovaschools.com.gestion_laboratorio.repository.IncidenciaRepository;
import org.springframework.stereotype.Service;
import java.time.LocalDateTime;
import java.util.List;

@Service
public class IncidenciaService {

    private final IncidenciaRepository incidenciaRepository;

    public IncidenciaService(IncidenciaRepository incidenciaRepository) {
        this.incidenciaRepository = incidenciaRepository;
    }

    public List<Incidencia> listarTodas() {
        return incidenciaRepository.findAll();
    }

    public Incidencia reportarIncidencia(Incidencia incidencia) {
        incidencia.setEstado("ABIERTA");
        incidencia.setFecha_reporte(LocalDateTime.now());
        return incidenciaRepository.save(incidencia);
    }

    public Incidencia actualizarIncidencia(Integer id, Incidencia detalles) {
        return incidenciaRepository.findById(id).map(inc -> {
            inc.setDescripcion(detalles.getDescripcion());
            inc.setEstado(detalles.getEstado());
            if (detalles.getSeveridad() != null) {
                inc.setSeveridad(detalles.getSeveridad());
            }
            return incidenciaRepository.save(inc);
        }).orElseThrow(() -> new RuntimeException("Incidencia no encontrada"));
    }

    public boolean eliminarIncidencia(Integer id) {
        if (!incidenciaRepository.existsById(id)) {
            return false;
        }
        incidenciaRepository.deleteById(id);
        return true;
    }
}