"""Basic rule engine and command validation tests."""
from backend.main import ASSETS, TicketRequest, classify_status, state
import pytest

def test_seed_assets_are_registered():
    assert set(ASSETS)=={"MOTOR_014","CONVEYOR_002","PUMP_006","COMPRESSOR_003"}

def test_healthy_motor_has_plain_language_action():
    motor=state("MOTOR_014")
    assert motor["status"]=="NORMAL"
    assert "routine" in motor["recommendation"].lower()

def test_ticket_model_rejects_unknown_priority():
    with pytest.raises(Exception):
        TicketRequest(asset_id="MOTOR_014",issue="Inspect bearing",priority="URGENT")

def test_ticket_model_requires_issue():
    with pytest.raises(Exception):
        TicketRequest(asset_id="MOTOR_014",issue="")

def test_combined_early_trend_raises_advisory_before_warning_thresholds():
    assert classify_status(71.0,3.1,13.4)=="ADVISORY"
    assert classify_status(71.0,2.7,12.8)=="NORMAL"
