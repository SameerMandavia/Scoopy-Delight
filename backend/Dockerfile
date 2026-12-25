# Stage 1 builds the jar. Tests are skipped here: they need a database, and CI already runs them.
FROM maven:3.9-eclipse-temurin-21 AS build
WORKDIR /app
COPY pom.xml .
RUN mvn -q -B dependency:go-offline
COPY src ./src
RUN mvn -q -B package -DskipTests

# Stage 2 keeps only Java and the jar, and does not run as root
FROM eclipse-temurin:21-jre
WORKDIR /app
RUN useradd --system scoopy
USER scoopy
COPY --from=build /app/target/scoopy-backend-*.jar app.jar
# inside a container the server must listen on all addresses, not only localhost
ENV SERVER_ADDRESS=0.0.0.0
EXPOSE 8080
ENTRYPOINT ["java", "-XX:MaxRAMPercentage=70", "-jar", "app.jar"]
