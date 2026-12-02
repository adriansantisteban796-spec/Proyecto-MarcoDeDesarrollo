package innovaschools.com.gestion_laboratorio.service;

import innovaschools.com.gestion_laboratorio.model.Prestamo;
import innovaschools.com.gestion_laboratorio.repository.PrestamoRepository;
import org.springframework.stereotype.Service;
import java.time.LocalDateTime;
import java.util.List;

@Service
public class PrestamoService {

    private final PrestamoRepository prestamoRepository;

    public PrestamoService(PrestamoRepository prestamoRepository) {
        this.prestamoRepository = prestamoRepository;
    }

    public List<Prestamo> listarTodos() {
        return prestamoRepository.findAll();
    }

    public Prestamo registrarPrestamo(Prestamo prestamo) {
        // Aquí va la lógica de negocio que antes estaba en el Controller
        prestamo.setFecha_salida(LocalDateTime.now());
        prestamo.setEstado("ACTIVO");
        return prestamoRepository.save(prestamo);
    }

    public Prestamo devolverEquipo(Integer id) {
        Prestamo prestamo = prestamoRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Préstamo no encontrado"));
        prestamo.setEstado("DEVUELTO");
        prestamo.setFecha_devolucion(LocalDateTime.now());
        return prestamoRepository.save(prestamo);
    }

    public boolean eliminarPrestamo(Integer id) {
        if (!prestamoRepository.existsById(id)) {
            return false;
        }
        prestamoRepository.deleteById(id);
        return true;
    }
}