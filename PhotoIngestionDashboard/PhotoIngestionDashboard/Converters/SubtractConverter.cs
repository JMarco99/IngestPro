using Avalonia.Data.Converters;
using System;
using System.Globalization;

namespace PhotoIngestionDashboard.Converters
{
    public class SubtractConverter : IValueConverter
    {
        public object? Convert(object? value, Type targetType, object? parameter, CultureInfo culture)
        {
            if (value is double doubleValue && parameter is string paramStr)
            {
                if (double.TryParse(paramStr, out double subtract))
                {
                    return Math.Max(0, doubleValue - subtract);
                }
            }

            return value;
        }

        public object? ConvertBack(object? value, Type targetType, object? parameter, CultureInfo culture)
        {
            throw new NotImplementedException();
        }
    }
}
