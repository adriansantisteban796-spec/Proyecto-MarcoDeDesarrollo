package innovaschools.com.gestion_laboratorio.controller;

import innovaschools.com.gestion_laboratorio.model.Mantenimiento;
import innovaschools.com.gestion_laboratorio.service.MantenimientoService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/mantenimientos")
public class MantenimientoController {

    private final MantenimientoService mantenimientoService;

    public MantenimientoController(MantenimientoService mantenimientoService) {
        this.mantenimientoService = mantenimientoService;
    }

    @GetMapping
    public ResponseEntity<List<Mantenimiento>> listarMantenimientos() {
        return ResponseEntity.ok(mantenimientoService.listarTodos());
    }

    @PostMapping
    public ResponseEntity<Mantenimiento> programarMantenimiento(@RequestBody Mantenimiento mantenimiento) {
        return ResponseEntity.ok(mantenimientoService.programarMantenimiento(mantenimiento));
    }

    @PutMapping("/{id}")
    public ResponseEntity<?> actualizarMantenimiento(@PathVariable Integer id, @RequestBody Mantenimiento detalles) {
        try {
            return ResponseEntity.ok(mantenimientoService.actualizarMantenimiento(id, detalles));
        } catch (RuntimeException e) {
            return ResponseEntity.notFound().build();
        }
    }

    @PutMapping("/{id}/finalizar")
    public ResponseEntity<?> finalizarMantenimiento(@PathVariable Integer id) {
        try {
            return ResponseEntity.ok(mantenimientoService.finalizarMantenimiento(id));
        } catch (RuntimeException e) {
            return ResponseEntity.notFound().build();
        }
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<?> eliminarMantenimiento(@PathVariable Integer id) {
        if (!mantenimientoService.eliminarMantenimiento(id)) {
            return ResponseEntity.notFound().build();
        }
        return ResponseEntity.ok().build();
    }
}