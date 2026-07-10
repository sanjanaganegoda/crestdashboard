from aggregator.scheduler import scheduled_task

def test_scheduled_task(mocker):
    mocker.patch("aggregator.utils.fetch_metrics", return_value=[
        {"name": "test_metric", "value": 10, "timestamp": "2024-12-15T12:00:00"}
    ])
    mock_insert = mocker.patch("aggregator.redshift_client.insert_aggregated_data")

    scheduled_task()

    mock_insert.assert_called_once_with([
        {"name": "test_metric", "value": 10, "timestamp": "2024-12-15T12:00:00"}
    ])
