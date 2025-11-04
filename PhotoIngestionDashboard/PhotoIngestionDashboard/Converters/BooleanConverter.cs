using Avalonia.Data.Converters;
using Avalonia.Media;
using System;
using System.Globalization;

namespace PhotoIngestionDashboard.Converters
{
    public class BooleanConverter : IValueConverter
    {
        public object? Convert(object? value, Type targetType, object? parameter, CultureInfo culture)
        {
            if (value is bool boolValue && parameter is string param)
            {
                if (param == "OnlineColor")
                {
                    // Return green if online, red if offline
                    return boolValue
                        ? new SolidColorBrush(Color.Parse("#10B981"))
                        : new SolidColorBrush(Color.Parse("#EF4444"));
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
