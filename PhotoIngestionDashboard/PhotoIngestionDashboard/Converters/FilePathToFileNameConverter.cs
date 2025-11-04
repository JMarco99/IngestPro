using Avalonia.Data.Converters;
using System;
using System.Globalization;
using System.IO;

namespace PhotoIngestionDashboard.Converters
{
    public class FilePathToFileNameConverter : IValueConverter
    {
        public object? Convert(object? value, Type targetType, object? parameter, CultureInfo culture)
        {
            if (value is string filePath && !string.IsNullOrEmpty(filePath))
            {
                try
                {
                    return Path.GetFileName(filePath);
                }
                catch
                {
                    return filePath;
                }
            }

            return string.Empty;
        }

        public object? ConvertBack(object? value, Type targetType, object? parameter, CultureInfo culture)
        {
            throw new NotImplementedException();
        }
    }
}
