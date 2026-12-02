package innovaschools.com.gestion_laboratorio.service;

import innovaschools.com.gestion_laboratorio.model.LoginRequest;
import innovaschools.com.gestion_laboratorio.model.Usuario;
import innovaschools.com.gestion_laboratorio.repository.UsuarioRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import java.util.Map;

@Service
public class AuthService {

    private final UsuarioRepository usuarioRepository;
    private final JwtService jwtService;
    private final PasswordService passwordService;

    public AuthService(UsuarioRepository usuarioRepository,
                       JwtService jwtService,
                       PasswordService passwordService) {
        this.usuarioRepository = usuarioRepository;
        this.jwtService = jwtService;
        this.passwordService = passwordService;
    }

    public String iniciarSesion(LoginRequest loginRequest) {
        if (loginRequest == null
                || loginRequest.getCorreo() == null
                || loginRequest.getCorreo().isBlank()
                || loginRequest.getPassword() == null
                || loginRequest.getPassword().isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Debe ingresar correo y contraseña");
        }

        Usuario usuario = usuarioRepository.findByCorreo(loginRequest.getCorreo());

        if (usuario == null) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Correo o contraseña incorrectos");
        }

        if (!passwordService.coincide(loginRequest.getPassword(), usuario.getPassword())) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Correo o contraseña incorrectos");
        }

        // Las claves guardadas sin cifrar se cifran en el primer inicio de sesión
        if (!passwordService.estaCifrada(usuario.getPassword())) {
            usuario.setPassword(passwordService.cifrar(loginRequest.getPassword()));
            usuarioRepository.save(usuario);
        }

        return jwtService.generarToken(usuario.getCorreo(), usuario.getRol());
    }

    public Map<String, String> obtenerUsuarioAutenticado(String authorization) {
        if (authorization == null || !authorization.startsWith("Bearer ")) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Debe enviar un token JWT");
        }

        String token = authorization.substring(7);

        if (!jwtService.tokenValido(token)) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Token inválido o expirado");
        }

        String correo = jwtService.obtenerCorreo(token);
        String rol = jwtService.obtenerRol(token);

        return Map.of(
                "correo", correo,
                "rol", rol
        );
    }
}