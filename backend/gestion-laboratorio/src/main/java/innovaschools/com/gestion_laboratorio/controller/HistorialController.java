package innovaschools.com.gestion_laboratorio.controller;

import innovaschools.com.gestion_laboratorio.service.HistorialService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/historial")
public class HistorialController {

    private final HistorialService historialService;

    public HistorialController(HistorialService historialService) {
        this.historialService = historialService;
    }

    @GetMapping("/equipo/{idEquipo}")
    public ResponseEntity<?> historialEquipo(@PathVariable Integer idEquipo) {
        return ResponseEntity.ok(historialService.obtenerHistorialEquipo(idEquipo));
    }
}