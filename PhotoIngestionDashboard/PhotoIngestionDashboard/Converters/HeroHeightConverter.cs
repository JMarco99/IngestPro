using Avalonia.Data.Converters;
using System;
using System.Globalization;

namespace PhotoIngestionDashboard.Converters
{
    public class HeroHeightConverter : IValueConverter
    {
        public object? Convert(object? value, Type targetType, object? parameter, CultureInfo culture)
        {
            if (value is double height)
            {
                // Reserve some space for the filmstrip (typically 160-200px)
                return Math.Max(0, height - 200);
            }

            return value;
        }

        public object? ConvertBack(object? value, Type targetType, object? parameter, CultureInfo culture)
        {
            throw new NotImplementedException();
        }
    }
}
