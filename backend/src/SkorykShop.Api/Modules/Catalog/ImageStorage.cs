namespace SkorykShop.Api.Modules.Catalog;

/// <summary>
/// Zapisuje zdjęcia w folderze na dysku (<c>Uploads:Path</c>, domyślnie <c>uploads</c> obok aplikacji).
/// Pliki są dostępne pod adresem <c>/uploads/{nazwa}</c>.
/// </summary>
public class ImageStorage
{
    public const string RequestPath = "/uploads";
    public const long MaxFileSize = 10 * 1024 * 1024;

    public ImageStorage(IConfiguration configuration, IHostEnvironment environment)
    {
        var configured = configuration["Uploads:Path"];
        RootPath = string.IsNullOrWhiteSpace(configured)
            ? Path.Combine(environment.ContentRootPath, "uploads")
            : Path.GetFullPath(configured, environment.ContentRootPath);
        Directory.CreateDirectory(RootPath);
    }

    public string RootPath { get; }

    public static string UrlFor(string fileName) => $"{RequestPath}/{fileName}";

    /// <summary>Sprawdza plik. Zwraca komunikat błędu albo <c>null</c>, gdy plik jest poprawny.</summary>
    public static async Task<string?> ValidateAsync(IFormFile file)
    {
        if (file.Length == 0)
        {
            return $"Plik {file.FileName} jest pusty.";
        }
        if (file.Length > MaxFileSize)
        {
            return $"Plik {file.FileName} jest większy niż 10 MB.";
        }
        return await DetectExtensionAsync(file) is null
            ? $"Plik {file.FileName} nie jest zdjęciem JPG, PNG ani WebP."
            : null;
    }

    /// <summary>Zapisuje plik pod nową, losową nazwą i zwraca tę nazwę.</summary>
    public async Task<string> SaveAsync(IFormFile file)
    {
        var extension = await DetectExtensionAsync(file)
            ?? throw new InvalidOperationException("Nieobsługiwany format pliku.");
        var fileName = $"{Guid.NewGuid():N}{extension}";

        await using var target = File.Create(Path.Combine(RootPath, fileName));
        await file.CopyToAsync(target);
        return fileName;
    }

    public void Delete(string? fileName)
    {
        if (string.IsNullOrEmpty(fileName))
        {
            return;
        }
        var path = Path.Combine(RootPath, Path.GetFileName(fileName));
        if (File.Exists(path))
        {
            File.Delete(path);
        }
    }

    /// <summary>
    /// Rozpoznaje format po pierwszych bajtach pliku, a nie po nazwie,
    /// bo nazwę i typ MIME łatwo podrobić.
    /// </summary>
    private static async Task<string?> DetectExtensionAsync(IFormFile file)
    {
        var header = new byte[12];
        await using var stream = file.OpenReadStream();
        var read = await stream.ReadAtLeastAsync(header, header.Length, throwOnEndOfStream: false);

        if (read >= 3 && header[0] == 0xFF && header[1] == 0xD8 && header[2] == 0xFF)
        {
            return ".jpg";
        }
        if (read >= 8 && header.AsSpan(0, 8).SequenceEqual(new byte[] { 0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A }))
        {
            return ".png";
        }
        if (read >= 12 && header.AsSpan(0, 4).SequenceEqual("RIFF"u8) && header.AsSpan(8, 4).SequenceEqual("WEBP"u8))
        {
            return ".webp";
        }
        return null;
    }
}
