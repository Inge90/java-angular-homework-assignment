# Stage 1: Build the backend jar
FROM eclipse-temurin:25-jdk AS builder
WORKDIR /app

# Copy Maven wrapper configuration and dependencies
COPY .mvn/ .mvn
COPY mvnw pom.xml ./
RUN chmod +x mvnw

# Download dependencies (cached layer)
RUN ./mvnw dependency:resolve

# Copy source and build
COPY src ./src
RUN ./mvnw clean package -DskipTests

# Stage 2: Run the backend jar
FROM eclipse-temurin:25-jre
WORKDIR /app

# Copy built jar from builder stage
COPY --from=builder /app/target/*.jar app.jar

# Ensure the data directory exists for persistent SQLite database
RUN mkdir -p /app/data

EXPOSE 8080

ENTRYPOINT ["java", "-jar", "app.jar"]
