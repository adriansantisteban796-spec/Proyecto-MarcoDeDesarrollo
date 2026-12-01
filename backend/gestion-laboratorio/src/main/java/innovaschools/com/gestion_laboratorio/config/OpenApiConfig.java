package innovaschools.com.gestion_laboratorio.config;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import io.swagger.v3.oas.models.Components;
import io.swagger.v3.oas.models.OpenAPI;
import io.swagger.v3.oas.models.info.Info;
import io.swagger.v3.oas.models.security.SecurityRequirement;
import io.swagger.v3.oas.models.security.SecurityScheme;

@Configuration
public class OpenApiConfig {

    private static final String ESQUEMA = "bearerAuth";

    @Bean
    public OpenAPI apiGestionLaboratorio() {
        return new OpenAPI()
                .info(new Info()
                        .title("API Gestion de Laboratorios - Spring Security JWT")
                        .version("1.0")
                        .description("API REST de Innova Schools para equipos, reservas de laboratorio, "
                                + "prestamos, incidencias y mantenimientos. Obtenga el token en "
                                + "POST /api/login y uselo con el boton Authorize."))
                .addSecurityItem(new SecurityRequirement().addList(ESQUEMA))
                .components(new Components()
                        .addSecuritySchemes(ESQUEMA, new SecurityScheme()
                                .name(ESQUEMA)
                                .type(SecurityScheme.Type.HTTP)
                                .scheme("bearer")
                                .bearerFormat("JWT")));
    }
}
