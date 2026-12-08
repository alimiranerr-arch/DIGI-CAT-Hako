import importlib.util, json, tempfile, unittest
from pathlib import Path
MODULE_PATH=Path(__file__).resolve().parents[1]/"tools"/"convert_crcd_pose.py"
spec=importlib.util.spec_from_file_location("pose_converter",MODULE_PATH)
module=importlib.util.module_from_spec(spec); spec.loader.exec_module(module)

class PoseConverterTests(unittest.TestCase):
    def sample(self):
        return {"record_id":"frame-1","subject_id":"cat-A","image_width":1000,"image_height":500,"keypoints":{n:[100+i*10,100+i*5,.9] for i,n in enumerate(module.KEYPOINTS)}}
    def test_18_points_normalized(self):
        r=module.normalize_pose(self.sample())
        self.assertEqual(len(r["keypoints"]),18)
        self.assertEqual(r["keypoints"]["left_back_paw"]["x"],.1)
        self.assertEqual(r["features"]["visible_keypoint_count"],18)
    def test_occluded_and_out_of_frame_points_stay_null(self):
        s=self.sample(); s["keypoints"]["nose"]=None; s["keypoints"]["tip_of_tail"]=[2000,10,1]
        r=module.normalize_pose(s)
        self.assertIsNone(r["keypoints"]["nose"]); self.assertIsNone(r["keypoints"]["tip_of_tail"])
        self.assertEqual(r["features"]["visible_keypoint_count"],16)
    def test_missing_source_or_subject_identity_rejected(self):
        for field in ("record_id","subject_id"):
            s=self.sample(); s.pop(field)
            with self.assertRaises(ValueError): module.normalize_pose(s)
        s=self.sample(); s["record_id"]="  "
        with self.assertRaises(ValueError): module.normalize_pose(s)
    def test_invalid_dimensions_rejected(self):
        s=self.sample(); s["image_width"]=0
        with self.assertRaises(ValueError): module.normalize_pose(s)
    def test_json_records_envelope(self):
        with tempfile.TemporaryDirectory() as d:
            p=Path(d)/"poses.json"; p.write_text(json.dumps({"records":[self.sample()]}))
            self.assertEqual(len(module.load_records(p)),1)
    def test_csv_interchange(self):
        with tempfile.TemporaryDirectory() as d:
            p=Path(d)/"poses.csv"
            headers=["record_id","subject_id","image_width","image_height"]
            values=["csv-1","cat-1","640","480"]
            for i,n in enumerate(module.KEYPOINTS):
                headers += [n+"_x",n+"_y",n+"_confidence"]; values += [str(10+i),str(20+i),".8"]
            p.write_text(",".join(headers)+"\n"+",".join(values)+"\n")
            result=module.normalize_pose(module.load_records(p)[0])
            self.assertEqual(result["features"]["visible_keypoint_count"],18)

if __name__=="__main__": unittest.main()
