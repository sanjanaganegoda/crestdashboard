from aggregator.redshift_client import insert_aggregated_data

def test_insert_aggregated_data(mocker):
    mock_connect = mocker.patch("aggregator.redshift_client.connect_to_redshift")
    mock_cursor = mock_connect.return_value.cursor.return_value

    test_metrics = [
        {"name": "appointments", "value": 100, "timestamp": "2024-12-15T12:00:00"}
    ]

    insert_aggregated_data(test_metrics)

    mock_cursor.execute.assert_called_once_with(
        """
        INSERT INTO aggregated_metrics (metric_name, metric_value, timestamp)
        VALUES (%s, %s, %s)
        """,
        ("appointments", 100, "2024-12-15T12:00:00")
    )
