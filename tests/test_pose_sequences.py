import importlib.util, unittest
from pathlib import Path
MODULE_PATH=Path(__file__).resolve().parents[1]/"tools"/"analyze_pose_sequences.py"
spec=importlib.util.spec_from_file_location("pose_sequences",MODULE_PATH)
module=importlib.util.module_from_spec(spec); spec.loader.exec_module(module)
def row(rid,subject,t,x):
 return {"record_id":rid,"subject_id":subject,"timestamp_seconds":t,"keypoints":{"neck":{"x":x,"y":.5},"left_shoulder":{"x":x,"y":.4},"right_shoulder":{"x":x,"y":.4}}}
class TemporalPoseTests(unittest.TestCase):
 def test_velocity_and_direction(self):
  r=module.analyze_sequences({"records":[row("a","cat-A",0,.1),row("b","cat-A",1,.4)]})["records"][1]["motion"]
  self.assertTrue(r["valid"]); self.assertAlmostEqual(r["normalized_speed_per_second"],.3); self.assertEqual(r["direction"],"right")
 def test_subjects_are_not_joined(self):
  r=module.analyze_sequences({"records":[row("a","A",0,.1),row("b","B",1,.9)]})
  self.assertEqual(r["subject_count"],2); self.assertFalse(any(x["motion"]["valid"] for x in r["records"]))
 def test_frame_index_requires_fps(self):
  data={"records":[{"subject_id":"c","frame_index":0,"keypoints":{}},{"subject_id":"c","frame_index":1,"keypoints":{}}]}
  with self.assertRaises(ValueError): module.analyze_sequences(data)
  self.assertEqual(module.analyze_sequences(data,fps=2)["records"][1]["timestamp_seconds"],.5)
 def test_large_gap_and_duplicate_timestamp(self):
  r=module.analyze_sequences({"records":[row("a","c",0,.1),row("b","c",3,.5),row("c","c",3,.6)]},max_gap_seconds=1)
  self.assertFalse(r["records"][1]["motion"]["valid"]); self.assertFalse(r["records"][2]["motion"]["valid"])
 def test_missing_center_is_safe(self):
  r=module.analyze_sequences({"records":[row("a","c",0,.1),{"record_id":"b","subject_id":"c","timestamp_seconds":1,"keypoints":{}}]})
  self.assertFalse(r["records"][1]["motion"]["valid"])
if __name__=="__main__": unittest.main()
