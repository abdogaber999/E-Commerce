# API image for the free hosted demo (Render). The Angular client is hosted
# separately as a static site.
FROM mcr.microsoft.com/dotnet/sdk:8.0 AS build
WORKDIR /src

# Copy project files first so restore is cached between code changes.
# Folder names contain spaces, so every path is quoted.
COPY ["E Commerce.Domain/E Commerce.Domain.csproj", "E Commerce.Domain/"]
COPY ["E Commerce.Shared/E Commerce.Shared.csproj", "E Commerce.Shared/"]
COPY ["E Commerce.Services Abstraction/E Commerce.ServicesAbstraction.csproj", "E Commerce.Services Abstraction/"]
COPY ["E Commerce.Services/E Commerce.Services.csproj", "E Commerce.Services/"]
COPY ["E Commerce.Presistance/E Commerce.Persistence.csproj", "E Commerce.Presistance/"]
COPY ["E Commerce.Presentation/E Commerce.Presentation.csproj", "E Commerce.Presentation/"]
COPY ["E-Commerce.Web/E-Commerce.Web.csproj", "E-Commerce.Web/"]
RUN dotnet restore "E-Commerce.Web/E-Commerce.Web.csproj"

COPY . .
RUN dotnet publish "E-Commerce.Web/E-Commerce.Web.csproj" -c Release -o /app/publish --no-restore

FROM mcr.microsoft.com/dotnet/aspnet:8.0 AS final
WORKDIR /app
COPY --from=build /app/publish .
ENV ASPNETCORE_ENVIRONMENT=Production
# Render provides PORT; Program.cs binds to it. 8080 is the local default.
ENV PORT=8080
EXPOSE 8080
ENTRYPOINT ["dotnet", "E-Commerce.Web.dll"]
